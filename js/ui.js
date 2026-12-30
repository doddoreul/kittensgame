/* global
    WLeftPanel
    WMidPanel
    WToolbar,
    WQueue
*/


/**
 * dojo bridge for react components, use this sparringly
 * (TODO: consider using HOC for boilerplate like)
 * 
 *  getInitialState: function(){
        return {game: this.props.game};
    },
    
    componentDidMount: function(){
        var self = this;
        this.onUpdateHandler = dojo.subscribe("ui/update", function(game){
            self.setState({game: game});
        });
    },

    componentWillUnmount(){
        dojo.unsubscribe(this.onUpdateHandler);
    },
 */

var $r = React.createElement;
dojo.declare("mixin.IReactAware", null, {
    component: null,
    container: null,

    constructor: function(component, game){
        this.component = component;
        this.game = game;
    },

    render: function(container){
        this.game.ui.dirtyComponents.push(this);

        React.render($r(this.component, {
            game: this.game
        }), container);

        this.container = container;
        return container;
    },

    update: function(){

    },

    //does not seem to be called automatically
    destroy: function(){
        if (!this.container){
            throw "Integrity failure, trying to unmount component on an empty container";
        }
        React.unmountComponentAtNode(this.container);
    }
});

/**
 * Class that provides an abstraction layer for UI/model communication
 * Extended in web version and in mobile version, so change signatures below only if you can change them in mobile too!
 */
dojo.declare("classes.ui.UISystem", null, {
    game: null,

    setGame: function(game){
        this.game = game;
    },

    render: function(){
    },

    update: function(){
    },

    updateOptions: function(){
    },

	unlockScheme: function(name) {
	},

	relockSchemes: function() {
	},

    notifyLogEvent: function(logmsg) {
    },

    confirm: function(title, msg, callbackOk, callbackCancel) {
    },

    openPopupPage: function(pageName) {
    },

    pulse: function(node){
    },

    displayAutosave: function(){
    },

    resetConsole: function(){
    },

    renderFilters: function(){
    },

    renderConsoleLog: function() {
    },

    saveExport: function(encodedData) {
    },

    observeCallback: function(){
    },

    observeClear: function(){
    },

    updateCalendar: function(){
    },

    updateLanguage: function() {
    },

    updateNotation: function() {
    },

    load: function(){

    },

    save: function(){

    },

    isEffectMultiplierEnabled: function(){
        return false;
    },

    /**
     * Lays out one resource breakdown row (see GamePage.getStackElemString).
     * The legacy tooltip is a flat text blob, so the value is floated to the right
     * and rows are separated by line breaks.
     */
    formatStackRow: function(label, value){
        return label + "&nbsp;<div style=\"float: right;\">" + value + "</div><br>";
    },

    checkForUpdates: function(){
        //nothing
    }
});

/**
 * Legacy UI renderer
 */
dojo.declare("classes.ui.DesktopUI", classes.ui.UISystem, {
    containerId: null,
    toolbar: null,
    calenderDivTooltip: null,
    calendarSignSpanTooltip: null,

    favoritesTabVisible: false,
    favoriteListSignature: null,
    consumptionTabVisible: false,
    consumptionSignature: null,
    consumptionResource: null,

    fontSize: null,

    //current selected game tab
    activeTabId: "Bonfire",

    _activeTabStorageKey: "kg.activeTabId",

    keyStates: {
        shiftKey: false,
        ctrlKey: false,
        altKey: false
    },

    isDisplayOver: false,
    isCenter: false,

    defaultSchemes: ["default"].concat(new classes.KGConfig().statics.defaultSchemes),
    allSchemes: ["default"].concat(new classes.KGConfig().statics.schemes),

    dirtyComponents: [],

    constructor: function(containerId){
        this.containerId = containerId;

        try {
            this.activeTabId = localStorage.getItem(this._activeTabStorageKey) || "Bonfire";
        } catch (e) {
            this.activeTabId = "Bonfire";
        }

        dojo.connect($("html")[0],"onclick", this, function() {
            this.game.stats.getStat("totalClicks").val += 1;
        });

        dojo.connect($("html")[0], "onkeyup", this, function (event) {

            // Allow user extensibility to keybindings in core events
            var keybinds = [
                {
                    name: "Bonfire",
                    key: "B",
                    shift: true,
                    alt: false,
                    control: false
                },
                {
                    name: "Village",
                    key: "V",
                    shift: true,
                    alt: false,
                    control: false
                },
                {
                    name: "Science",
                    key: "S",
                    shift: true,
                    alt: false,
                    control: false
                },
                {
                    name: "Workshop",
                    key: "W",
                    shift: true,
                    alt: false,
                    control: false
                },
                {
                    name: "Trade",
                    key: "T",
                    shift: true,
                    alt: false,
                    control: false
                },
                {
                    name: "Religion",
                    key: "R",
                    shift: true,
                    alt: false,
                    control: false
                },
                {
                    name: "Space",
                    key: "P",
                    shift: true,
                    alt: false,
                    control: false
                },
                {
                    name: "Time",
                    key: "I",
                    shift: true,
                    alt: false,
                    control: false
                },
                {
                    name: "Achievements",
                    key: "M",
                    shift: true,
                    alt: false,
                    control: false
                },
                {
                    name: "Stats",
                    key: "A",
                    shift: true,
                    alt: false,
                    control: false
                },
                {
                    name: "Challenges",
                    key: "C",
                    shift: true,
                    alt: false,
                    control: false
                },
                {
                    name: "Close Options",
                    key: "Escape",
                    shift: false,
                    alt: false,
                    control: false,
					action: function(){ $("div.dialog:visible").last().hide(); }
                }
            ];

            //babel someday

            /*var allKeybinds = typeof userKeybinds != 'undefined' ? userKeybinds.concat(keybinds) : keybinds;
            var keybind = allKeybinds.find(function(x){
                return x.key === event.key &&
                x.shift == event.shiftKey &&
                x.alt == event.altKey &&
                x.control == event.ctrlKey; });*/

            var keybind = null;
            for (var i in keybinds){
                var k = keybinds[i];
                if (k.key === event.key &&
                    k.shift == event.shiftKey &&
                    k.alt == event.altKey &&
                    k.control == event.ctrlKey
                ){
                    keybind = k;
                    break;
                }
            }

            var targetType = event.target.type;
			var isInputElement = event.target.tagName === "TEXTAREA" ||
				(event.target.tagName === "INPUT" && (
                    targetType === "text" || targetType === "number" || targetType === "password" || targetType === "email"
                ));
            var isTabNumber = ((event.keyCode >= 48 && event.keyCode <= 57) || (event.keyCode >= 96 && event.keyCode <= 105));
            //console.log(isTabNumber, event.keyCode);

            if (keybind && keybind.action) {
                // If a keybind is found and has a specific action
                keybind.action();
            } else if (!isInputElement && isTabNumber){
                var tabIndex = 9;
                if (event.keyCode >= 97) { //numpad
                    tabIndex = event.keyCode - 97;
                } else if (event.keyCode >= 49 && event.keyCode <= 57) { //number row
                    tabIndex = event.keyCode - 49;
                }
                if (this.game.tabs[tabIndex].visible){
                    this.game.ui.setActiveTab(this.game.tabs[tabIndex].tabId);
                    this.game.ui.render();
                }
            } else if (!isInputElement && (event.keyCode == 37 || event.keyCode == 39)){ //left arrow, right arrow
                var visibleTabs = [];
                var activeTabIndex = 0;
                for (var i = 0; i < this.game.tabs.length; i++){
                    var tab = this.game.tabs[i];
                    if (tab.visible){
                        if (tab.tabId == this.game.ui.activeTabId){
                            activeTabIndex = visibleTabs.length;
                        }
                        visibleTabs.push(tab);
                    }
                }
                var jump = event.keyCode == 37 ? -1 : 1;
                var switchTab = visibleTabs[activeTabIndex + jump];
                if (switchTab){
                    this.game.ui.setActiveTab(switchTab.tabId);
                    this.game.ui.render();
                }
            } else if (!isInputElement && keybind && keybind.name != this.game.ui.activeTabId ) {
                // If a keybound is found and the tab isn't current
                for (var i = 0; i < this.game.tabs.length; i++){
                    if (this.game.tabs[i].tabId === keybind.name && this.game.tabs[i].visible){
                        this.game.ui.setActiveTab(keybind.name);
                        this.game.ui.render();
                        break;
                    }
                }
            }
        });
    },

    setGame: function(game){
        this.game = game;

        //This tooltip needs to be created EXACTLY ONCE.
        //(Calling it more than once would create performance issues because (in the current implementation) old event
        // listeners don't ever get un-attached, which can cause noticeable lag when thousands of event listeners fire
        // simultaneously.  Un-attaching event listeners is hard because we're implementing them using anonymous functions.)
        //It needs to be created AFTER the game is created, so it can't happen in the DesktopUI#constructor.
        UIUtils.attachTooltip(game, $("#undoBtn")[0], -30, -30, function() {
            var undoState = game.undoChange;
            if (undoState) {
                return undoState.getEventDescription(undoState.events[0]);
            }
            //Else, undoState doesn't exist currently:
            return "";
        });

        UIUtils.attachTooltip(game, $("#schemeTip")[0], 0, 20, function() {
            return "<div class='option-tooltip'>" + $I("ui.option.scheme.tip") + "</div>";
        });
    },

    setActiveTab: function(tabId){
        this.activeTabId = tabId;
        try {
            localStorage.setItem(this._activeTabStorageKey, tabId);
        } catch (e) {}
    },

    render: function(){
        //Batching (see GamePage#render): collapse the rebuilds a batch of queue purchases asks for
        if (this.game && this.game.renderDeferred) {
            this.game.renderPending = true;
            return;
        }

        var game = this.game;

        var midColumn = dojo.byId("midColumn");
        var scrollPosition = midColumn.scrollTop;

        var container = dojo.byId(this.containerId);

        //unmount everything that relies on the container
        for (var i in this.dirtyComponents){
            this.dirtyComponents[i].destroy();
        }
        this.dirtyComponents = [];
        dojo.empty(container);

        var tabNavigationDiv = dojo.create("div", { className: "tabsContainer"}, container);

        //TODO: remove hardcoded id?
        //this.toolbar.render(dojo.byId("headerToolbar"));

        game.calendar.render();

        var visibleTabs = [];

        for (var i = 0; i < game.tabs.length; i++){
            var tab = game.tabs[i];
            tab.domNode = null;
            if (tab.visible){
                visibleTabs.push(tab);
            }
        }

        //A persisted tab can end up locked after a reset (workshop, space...). Fall back to the
        //first visible one instead of rendering a tab the nav bar does not offer.
        var activeTabVisible = false;
        for (var v = 0; v < visibleTabs.length; v++){
            if (visibleTabs[v].tabId == this.activeTabId){
                activeTabVisible = true;
                break;
            }
        }
        if (!activeTabVisible && visibleTabs.length){
            this.setActiveTab(visibleTabs[0].tabId);
        }

        for (var i = 0; i < visibleTabs.length; i++){
            var tab = visibleTabs[i];

            tab.updateTab();
            var tabLink = dojo.create("a", {
                href:"#",
                innerHTML: tab.tabName,
                className: "tab " + tab.tabId,
                style : {
                    whiteSpace: "nowrap"
                }
            }, tabNavigationDiv);
            tab.domNode = tabLink;

            if (this.activeTabId == tab.tabId){
                dojo.addClass(tabLink, "activeTab");
            }


            dojo.connect(tabLink, "onclick", this,
                dojo.partial(
                    function(tab){
                        this.setActiveTab(tab.tabId);
                        this.render();

                        this.game.telemetry.logRouteChange(tab.tabId);
                    }, tab)
            );

            if (i < visibleTabs.length - 1){
                dojo.create("span", {innerHTML:" | "}, tabNavigationDiv);
            }
        }

        for (var i = 0; i < game.tabs.length; i++){
            var tab = game.tabs[i];

            if (this.activeTabId == tab.tabId){

                var divContainer = dojo.create("div", {
                    className: "tabInner " + tab.tabId
                }, container);

                tab.render(divContainer);

                break;
            }
        }



		if (!this.calenderDivTooltip){
            var calendarDiv = dojo.byId("calendarDiv");
            this.calenderDivTooltip = UIUtils.attachTooltip(game, calendarDiv, 0, 200, dojo.hitch(game.calendar, function() {
                var tooltip = "";
                var displayThreshold = 100000;
                if (this.year > displayThreshold) {
                    tooltip = $I("calendar.year.tooltip") + " " + this.year.toLocaleString();
                }

                if (game.science.get("paradoxalKnowledge").researched) {
                    if (this.year > displayThreshold) {
                        tooltip += "<br>";
                    }

                    var trueYear = Math.trunc(this.trueYear());
                    if (trueYear > displayThreshold) {
                        trueYear = trueYear.toLocaleString();
                    }
                    tooltip += $I("calendar.trueYear") + " " + trueYear;
                }
                return tooltip;
            }));
        }


		if (!this.calendarSignSpanTooltip){
            var calendarSignSpan = dojo.byId("calendarSign");
			this.calendarSignSpanTooltip = UIUtils.attachTooltip(game, calendarSignSpan, 0, 60, dojo.hitch(game.calendar, function() {
                var cycle = this.cycles[this.cycle];
                if (!cycle) {
                    return "";
                }

				var tooltip = dojo.create("div", { className: "button_tooltip" }, null);

				var cycleSpan = dojo.create("div", {
					innerHTML: cycle.title + " (" + $I("calendar.year") + " " + this.cycleYear + ")",
					style: { textAlign: "center", clear: "both"}
				}, tooltip );

				// Cycle Effects
				if (game.prestige.getPerk("numerology").researched) {
					dojo.style(cycleSpan, "borderBottom", "1px solid gray");
					dojo.style(cycleSpan, "paddingBottom", "4px");

					dojo.create("div", {
						innerHTML: $I("cycle.effects.title") + ":",
						style: { textAlign: "center", paddingTop: "4px"}
					}, tooltip );

					var effects = cycle.effects;

					for (var effect in effects){
						var effectItemNode = dojo.create("div", null, tooltip);

						var effectMeta = game.getEffectMeta(effect);
						var effectTitle = effectMeta.title + ":";

						dojo.create("span", {
							innerHTML: effectTitle,
							style: {
								float: "left",
								fontSize: "16px"
							}
						}, effectItemNode );

						var effectMod = effects[effect] > 1 ? "+" : "";
						effectMod += ((effects[effect] - 1) * 100).toFixed(0) + "%";

						dojo.create("span", {
							innerHTML: effectMod,
							style: {
								float: "right",
								fontSize: "16px",
								paddingLeft: "6px"
							}
						}, effectItemNode );

						dojo.create("span", {
							innerHTML: "&nbsp;",
							style: {clear: "both" }
						}, effectItemNode );
					}
				}

				if (game.prestige.getPerk("numeromancy").researched && this.festivalDays) {
					// Cycle Festival Effects
					dojo.create("div", {
						innerHTML: $I("cycle.effects.festival.title"),
						style: { textAlign: "center"}
					}, tooltip );

					var effects = cycle.festivalEffects;

					for (var effect in effects){
						var effectItemNode = dojo.create("div", null, tooltip);

						var effectMeta = game.getEffectMeta(effect);
						var effectTitle = effectMeta.title + ":";

						dojo.create("span", {
							innerHTML: effectTitle,
							style: {
								float: "left",
								fontSize: "16px"
							}
						}, effectItemNode );

						var effectMod = effects[effect] > 1 ? "+" : "";
						effectMod += ((effects[effect] - 1) * 100).toFixed(0) + "%";

						dojo.create("span", {
							innerHTML: effectMod,
							style: {
								float: "right",
								fontSize: "16px",
								paddingLeft: "6px"
							}
						}, effectItemNode );

						dojo.create("span", {
							innerHTML: "&nbsp;",
							style: {clear: "both" }
						}, effectItemNode );
					}
				}
				return tooltip.outerHTML;

			}));
		}

        midColumn.scrollTop = scrollPosition;
        this.update();

        //-------------------------
        var now = new Date();
        if (now.getDate() == 1 && now.getMonth() == 3) {
            $(".console-intro").css("font-size", "300%").addClass("blaze").text($I("console.intro.zebra"));
        } else {
            $(".console-intro").css("font-size", "100%").removeClass("blaze").text($I("console.intro"));
        }

        React.render($r(WLeftPanel, {
            game: this.game
        }), document.getElementById("leftColumnViewport"));

        React.render($r(WMidPanel, {
            game: this.game
        }), document.getElementById("midColumnViewport"));

        if (this.game.getFeatureFlag("QUEUE")){
            React.render($r(WQueue, {
                game: this.game
            }), document.getElementById("queueViewport"));
        }

        React.render($r(WToolbar, {
            game: this.game
        }), document.getElementById("headerToolbar"));
    },

    //---------------------------------------------------------------
    update: function(){
        //TODO: use ui managers?
		this.updateTabs();
        this.updateFastHunt();
        this.updateFastPraise();
        this.updateCalendar();
        this.updateUndoButton();
        this.updateAdvisors();
        if (this.favoritesTabVisible) {
            this.renderFavorites();
        }
        if (this.consumptionTabVisible) {
            this.renderConsumption();
        }

        //this.toolbar.update();

        if (this.game.ticks % 5 == 0 && this.game.tooltipUpdateFunc) {
            this.game.tooltipUpdateFunc();
        }

		// clear tooltips/highlights if their owning element doesn't exist
		// anymore. if an element disappears (i.e. is removed from the DOM),
		// its onmouseout handler does not fire, so the highlights/tooltips
		// would get stuck.
		if (this.game.tooltipOwnerDomNode) {
			if (!document.contains(this.game.tooltipOwnerDomNode)) {
				UIUtils.hideTooltip(this.game);
			}
		}
		if (this.game.selectedBuildingDomNode) {
			if (!document.contains(this.game.selectedBuildingDomNode)) {
				this.game.clearSelectedObject();
			}
		}

        //wat
        /*React.render($r(WLeftPanel, {
            game: this.game
        }), document.getElementById("leftColumnViewport")); */
        this.game._publish("ui/update", this.game);
    },

	updateTabs: function() {
		var tabs = this.game.tabs;
		for (var i = 0; i < tabs.length; i++){
			var tab = tabs[i];

			if (tab.tabId == this.activeTabId){
				tab.update();
			}
        }
        if (this.game.village.leader) {
            dojo.query("a.tab.traitLeaderBonus").removeClass("traitLeaderBonus engineer metallurgist chemist merchant manager scientist wise");
            switch (this.game.village.leader.trait.name) {
                case "engineer": // Crafting bonuses
                    dojo.query("a.tab.Workshop").addClass("traitLeaderBonus" + " engineer");
                    break;
                case "metallurgist":
                    dojo.query("a.tab.Workshop").addClass("traitLeaderBonus" + " metallurgist");
                    break;
                case "chemist":
                    dojo.query("a.tab.Workshop").addClass("traitLeaderBonus" + " chemist");
                    break;
                case "merchant": // Trading bonus
                    dojo.query("a.tab.Trade").addClass("traitLeaderBonus" + " merchant");
                    break;
                case "manager": // Hunting bonus
                    dojo.query("a.tab.Village").addClass("traitLeaderBonus" + " manager");
                    break;
                case "scientist": // Science prices bonus
                    dojo.query("a.tab.Science").addClass("traitLeaderBonus" + " scientist");
                    break;
                case "wise": // Religion bonus
                    dojo.query("a.tab.Religion").addClass("traitLeaderBonus" + " wise");
                    break;
            }
        }
	},

    updateFastHunt: function(){
        if (!this.fastHuntContainer){
            this.fastHuntContainer = dojo.byId("fastHuntContainer");
        }
    },

    updateFastPraise: function(){
        if (!this.fastPraiseContainer){
            this.fastPraiseContainer = dojo.byId("fastPraiseContainer");
        }

        if (!this.fastPraiseContainer){
            return;
        }

        if (this.game.religion.faith > 0){
            if (this.fastPraiseContainer.style.visibility == "hidden"){
                this.fastPraiseContainer.style.visibility = "visible";
            }
        } else {
            if (this.fastPraiseContainer.style.visibility == "visible"){
                this.fastPraiseContainer.style.visibility = "hidden";
            }
        }
    },

    updateCalendar: function(){
        var calendar = this.game.calendar;
        var seasonTitle = calendar.getCurSeasonTitle();
        var hasCalendarTech = this.game.science.get("calendar").researched;

        var calendarDiv = dojo.byId("calendarDiv");
        if (hasCalendarTech){

            var mod = "";
            if (calendar.weather){
                mod = " (" + $I("calendar.weather." + calendar.weather) + ")";
            }

            var year = calendar.year;
            if (year > 100000){
                year = this.game.getDisplayValueExt(year, false, false, 0);
            }

            calendarDiv.innerHTML = $I("calendar.year.full", [year.toLocaleString(), seasonTitle + mod, Math.floor(calendar.day)]);
            document.title = $I("navbar.title") + " - " + $I("calendar.year.full", [this.game.getDisplayValueExt(calendar.year), seasonTitle, Math.floor(calendar.day)]);

            if (this.game.ironWill && calendar.observeBtn) {
                document.title = "[EVENT!]" + document.title;
            }

            var calendarSignSpan = dojo.byId("calendarSign");
            var cycle = calendar.cycles[calendar.cycle];
            if (cycle && this.game.science.get("astronomy").researched) {
                calendarSignSpan.style.color = calendar.cycleYearColor();
                calendarSignSpan.innerHTML = cycle.glyph + " ";
            }
        } else {
            calendarDiv.textContent = seasonTitle;
        }
    },
    //--------------------------------------------

    updateUndoButton: function(){
        var undoState = this.game.undoChange;
        var isVisible = (undoState !== null);
        $("#undoBtn").toggle(isVisible);

        if (isVisible) {
            $("#undoBtn").text($I("ui.undo", [Math.floor(undoState.ttl / this.game.ticksPerSecond)]));
        }
    },

    updateAdvisors: function(){
    },

    updateLanguage: function(){
        var languageSelector = $("#languageSelector");
        $("#languageApplyLink").toggle(languageSelector.val() != i18nLang.getLanguage());
    },

    applyLanguage: function() {
        var languageSelector = $("#languageSelector");
        i18nLang.updateLanguage(languageSelector.val());
        this.game.updateOptionsUI();
        window.location.reload();
    },

    updateNotation: function() {
        var notationSelector = $("#notationSelector");
        this.game.opts.notation = notationSelector.val();
    },


    updateOptions: function() {
        var game = this.game;

        if (game.unlockedSchemes.indexOf(game.colorScheme) < 0) {
            game.colorScheme = "default";
        }
        $("body").removeClass();
        $("body").addClass("scheme_" + game.colorScheme);
        // the sheet of a scheme is fetched the first time that scheme is used (boot only
        // preloads the saved one), hence loadTheme() here. shortcut: switching to a scheme
        // for the first time can paint the base scheme for a moment while its 7 KB sheet
        // arrives; prefetch the schemes of the options dropdown if that ever matters.
        if (window.loadTheme) {
            window.loadTheme(game.colorScheme, window.buildRevision);
        }
        if (!game.opts.hideBGImage) {
            $("body").addClass("with_background_image");
        }

        if (game.opts.tooltipsInRightColumn) {
            $("#tooltip").detach().appendTo("#rightColumn").addClass("tooltip-in-right-column");
        } else {
            $("#tooltip").detach().appendTo("#game").removeClass("tooltip-in-right-column");
        }

        game.settingsTab.render($("#optionsDiv")[0]);

        //The settingsTab above only handles boolean options; we must still handle non-booleans ourselves.
        $("#batchSize")[0].value = game.opts.batchSize;

        var selectedLang = i18nLang.getLanguage();
        var locales = i18nLang.getAvailableLocales();
        var labels = i18nLang.getAvailableLocaleLabels();
        var langSelector = $("#languageSelector");
        langSelector.empty();
        for (var i = 0; i < locales.length; i++) {
            $("<option />").attr("value", locales[i]).text(labels[locales[i]]).appendTo(langSelector);
        }
        langSelector.val(selectedLang);

        var selectedNotation = game.opts.notation;
        var notationSelect = $("#notationSelector");
        notationSelect.empty();
        var notations = new classes.KGConfig().statics.notations;
        for (var i in notations) {
            $("<option />").attr("value", notations[i]).text($I("opts.notation." + notations[i])).appendTo(notationSelect);
        }
        notationSelect.val(selectedNotation);


        var schemeSelect = $("#schemeToggle");
        schemeSelect.empty();
        for (var i = 0; i < this.allSchemes.length; ++i) {
            var scheme = this.allSchemes[i];
            var option = $("<option />").attr("value", scheme).text($I("opts.theme." + scheme));
            if (game.unlockedSchemes.indexOf(scheme) < 0) {
                if (this.defaultSchemes.indexOf(scheme) >= 0) {
                    game.unlockedSchemes.push(scheme);
                } else {
                    option.html("&nbsp;&nbsp;" + $I("opts.theme." + scheme)).attr("disabled", "disabled");
                }
            }
            option.appendTo(schemeSelect);
        }
        schemeSelect.val(game.colorScheme);
    },

	unlockScheme: function(name) {
		if (this.game.unlockedSchemes.indexOf(name) < 0) {
			$("#schemeToggle > option[value=" + name + "]").removeAttr("disabled");
			this.game.msg($I("opts.theme.unlocked") + $I("opts.theme." + name), "important");
			this.game.unlockedSchemes.push(name);
		}
	},

	relockSchemes: function() {
		this.game.unlockedSchemes = this.defaultSchemes;
		this.updateOptions();
	},

    displayAutosave: function(){
        dojo.style(dojo.byId("autosaveTooltip"), "opacity", "1");
        dojo.animateProperty({
            node:"autosaveTooltip",
            properties: {
                opacity: 0
            },
            duration: 1200,
        }).play();
    },

    getFontSize: function(){
        //account for themes like sleek that set the default font size to something other than 16
        if (this.fontSize == null){
            var computedStyle = getComputedStyle(dojo.byId("leftColumn")).fontSize;
            this.fontSize = parseInt(computedStyle, 10) || 16;
        }
        return this.fontSize;
    },

    zoomUp: function(){
        this.fontSize = this.getFontSize() + 1;
        this.updateFontSize();
    },
    zoomDown: function(){
        this.fontSize = this.getFontSize() - 1;
        if (this.fontSize < 1){
            this.fontSize = 1; //prevent resources text from disappearing altogether
        }
        this.updateFontSize();
    },
    updateFontSize: function(){
        $("#leftColumn").css("font-size", this.fontSize + "px");
    },

    loadLog: function(){ //actually loads log!
        $("#rightTabLog").show();
        $("#logLink").toggleClass("active", true);
        $("#queueLink").toggleClass("active", false);
        $("#favoritesLink").toggleClass("active", false);
        $("#consumptionLink").toggleClass("active", false);
        $("#rightTabQueue").hide();
        $("#rightTabFavorites").hide();
        $("#rightTabConsumption").hide();
        this.favoritesTabVisible = false;
        this.consumptionTabVisible = false;
    },
    loadQueue: function(){
        $("#rightTabLog").hide();
        $("#rightTabQueue").show();
        $("#logLink").toggleClass("active", false);
        $("#queueLink").toggleClass("active", true);
        $("#favoritesLink").toggleClass("active", false);
        $("#consumptionLink").toggleClass("active", false);
        $("#rightTabFavorites").hide();
        $("#rightTabConsumption").hide();
        this.favoritesTabVisible = false;
        this.consumptionTabVisible = false;
    },
    loadFavorites: function(){
        $("#rightTabLog").hide();
        $("#rightTabQueue").hide();
        $("#rightTabFavorites").show();
        $("#rightTabConsumption").hide();
        $("#logLink").toggleClass("active", false);
        $("#queueLink").toggleClass("active", false);
        $("#favoritesLink").toggleClass("active", true);
        $("#consumptionLink").toggleClass("active", false);
        this.favoritesTabVisible = true;
        this.consumptionTabVisible = false;
        this.renderFavorites(true);
    },
    loadConsumption: function(){
        $("#rightTabLog").hide();
        $("#rightTabQueue").hide();
        $("#rightTabFavorites").hide();
        $("#rightTabConsumption").show();
        $("#logLink").toggleClass("active", false);
        $("#queueLink").toggleClass("active", false);
        $("#favoritesLink").toggleClass("active", false);
        $("#consumptionLink").toggleClass("active", true);
        this.consumptionTabVisible = true;
        this.favoritesTabVisible = false;
        this.buildConsumptionSelect();
        this.renderConsumption(true);
    },
    selectConsumptionResource: function(resName){
        this.consumptionResource = resName;
        this.renderConsumption(true);
    },
    buildConsumptionSelect: function(){
        var select = dojo.byId("consumptionResourceSelect");
        if (!select) {
            return;
        }
        dojo.empty(select);
        var resources = this.game.resPool.resources.slice();
        resources.sort(function(a, b){
            return (a.title || a.name).localeCompare(b.title || b.name);
        });
        for (var i = 0; i < resources.length; i++) {
            var res = resources[i];
            if (!res || !res.name || !res.title) {
                continue;
            }
            dojo.create("option", { value: res.name, innerHTML: res.title }, select);
            if (!this.consumptionResource) {
                this.consumptionResource = res.name;
            }
        }
        if (this.consumptionResource) {
            select.value = this.consumptionResource;
        }
    },
    renderConsumption: function(force){
        if (!force && !this.consumptionTabVisible) {
            return;
        }
        var viewport = dojo.byId("consumptionViewport");
        var select = dojo.byId("consumptionResourceSelect");
        if (!viewport || !select) {
            return;
        }
        var resName = this.consumptionResource || select.value;
        if (!resName) {
            return;
        }
        var rows = this.game.getResourceConsumers(resName);
        var signature = resName + "|" + rows.map(function(row){
            return row.key + ":" + row.label + ":" + (row.auto === null ? "-" : (row.auto ? "1" : "0"));
        }).join("|");
        if (!force && signature === this.consumptionSignature) {
            return;
        }
        this.consumptionSignature = signature;
        dojo.empty(viewport);
        if (!rows.length) {
            var empty = dojo.create("div", { className: "consumption-empty" }, viewport);
            empty.textContent = $I("ui.consumption.empty");
            return;
        }
        for (var i = 0; i < rows.length; i++) {
            var row = rows[i];
            var rowNode = dojo.create("div", { className: "consumption-row" }, viewport);
            var label = dojo.create("span", { className: "consumption-label" }, rowNode);
            label.textContent = row.label;
            if (row.auto !== null) {
                var auto = dojo.create("span", {
                    className: "consumption-auto " + (row.auto ? "on" : "off")
                }, rowNode);
                auto.textContent = $I(row.auto ? "ui.consumption.autoOn" : "ui.consumption.autoOff");
            }
        }
    },
    renderFavorites: function(force){
        if (!force && !this.favoritesTabVisible) {
            return;
        }
        var viewport = dojo.byId("favoritesViewport");
        if (!viewport) {
            return;
        }
        var list = this.game.getFavoriteList();
        var signature = list.map(function(item){ return item.key + ":" + item.label; }).join("|");
        if (!force && signature === this.favoriteListSignature) {
            return;
        }
        this.favoriteListSignature = signature;
        dojo.empty(viewport);
        if (!list.length) {
            var empty = dojo.create("div", { className: "favorite-empty" }, viewport);
            empty.textContent = $I("ui.favorites.empty");
            return;
        }
        for (var i = 0; i < list.length; i++) {
            var row = dojo.create("div", { className: "favorite-item" }, viewport);
            row.textContent = "\u2605 " + list[i].label;
        }
    },
    resetConsole: function(){
        this.game.console.resetState();
    },

    renderFilters: function(){
        var console = this.game.console,
            filtersDiv = dojo.byId("logFilters");

        dojo.empty(filtersDiv);
        var show = false;

        var filtersSorted = Object.keys(console.filters).sort();
        for (var filterIndex in filtersSorted) {
            var fId = filtersSorted[filterIndex];
            if (console.filters[fId].unlocked) {
                this._createFilter(console.filters[fId], fId, filtersDiv);
                show = true;
            }
        }
        $("#logFiltersBlock").toggle(show);
    },

    onLoad: function(){
        var self = this;
        $(document).on("keyup keydown keypress", function(e){

            /*if (e.altKey){    //firefox shenenigans
                e.preventDefault();
                e.stopPropagation();
            }*/

            if (e.type === "keydown" && (e.ctrlKey || e.metaKey) && (e.key === "s" || e.keyCode === 83 || e.which === 83)) {
                e.preventDefault();
                e.stopPropagation();
                if (!self.game.isReadOnly()) {
                    self.game.saveUI();
                }
                return false;
            }

            self.keyStates = {
                shiftKey: e.shiftKey,
                ctrlKey: e.ctrlKey,
                altKey: e.altKey
            };
        });

        this.updateIndexHTMLLanguage();
    },

    updateIndexHTMLLanguage: function() {
        $("#save-link").text($I("menu.save"));
        $("#options-link").text($I("menu.options"));
        $("#reset-link").text($I("menu.reset"));
        $("#wipe-link").text($I("menu.wipe"));
        $("#getTheApp-link").text($I("menu.getTheApp"));

        $("#autosaveTooltip").text($I("ui.autosave.tooltip"));
        $("#saveTooltip").text($I("ui.save.tooltip"));
        $("#logLink").text($I("ui.log.link"));
        if (this.game.getFeatureFlag("QUEUE")){
            $("#queueLink").text($I("ui.queue.link"));
        }
        $("#favoritesLink").text($I("ui.favorites.link"));
        $("#consumptionLink").text($I("ui.consumption.link"));
        $("#clearLogHref").text($I("ui.clear.log"));
        $("#logFiltersBlockText").html("[<span id=\"filterIcon\">+</span>] " + $I("ui.log.filters.block")); //We don't want to have <span> tags inside the i18n text, so we'll move it here instead.
        $("#pauseBtn").text($I("ui.pause"));
        $("#pauseBtn").attr("title", $I("ui.pause.title"));
        $("#undoBtn").attr("title", $I("ui.undo.title"));
        $(".close").text($I("ui.close"));
        $("#optionLanguage").text($I("ui.option.language"));
        $("#addTranslationLink").text($I("ui.option.language.add"));
        $("#languageApplyLink").text($I("ui.option.language.apply"));
        $("#optionNotation").text($I("ui.option.notation"));
        $("#optionScheme").text($I("ui.option.scheme"));
        $("#schemeRelock").text($I("ui.option.scheme.relock"));
        $("#optionMore").text($I("ui.option.more"));
        $("#optionBatchSize").text($I("ui.option.batch.size"));
        $("#exportButton").attr("value", $I("ui.option.export.button"));
        $("#importButton").attr("value", $I("ui.option.import.button"));
        $("#exportTo").text($I("ui.option.export"));
        $("#exportToSimpleFile").attr("value", $I("ui.option.export.simple.file"));
        $("#exportToFullFile").attr("value", $I("ui.option.export.full.file"));
        $("#exportToText").text($I("ui.option.export.text"));
        $("#closeButton").attr("value", $I("ui.option.close.button"));
        $("#importWarning").text($I("ui.option.import.warning"));
        $("#importFromText").text($I("ui.option.import.from.text"));
        $("#doImportButton").attr("value",$I("ui.option.do.import.button"));
        $("#cancelButton").attr("value",$I("ui.option.cancel.button"));
        $("#appText").text($I("ui.option.app.text"));
        $("#appAndroid").text($I("ui.option.app.android"));
        $("#appIOS").text($I("ui.option.app.ios"));
    },

    _createFilter: function(filter, fId, filtersDiv){
        var id = "filter-" + fId;

        var checkbox = dojo.create("input", {
                id: id,
                type: "checkbox",
                checked: filter.enabled
        }, filtersDiv);
        dojo.connect(checkbox, "onclick", this, function(){
            filter.enabled = checkbox.checked;
        });

        dojo.create("label", {
            "for": id,
            innerHTML: filter.title
        }, filtersDiv);
        dojo.create("br", null, filtersDiv);
    },

    logMessagesToFade: 15, //how many messages to fade as they approach message limits

    renderConsoleLog: function() {
        var _console = this.game.console,
            messages = _console.messages;

        var gameLog = dojo.byId("gameLog");
        if (messages.length === 0) {
            return;
        }

        var messageLatest = messages[messages.length - 1];
        var messagePrevious = 1 < messages.length ? messages[messages.length - 2] : null;
        var insertDateHeader = !messagePrevious 
            || messageLatest.year !== messagePrevious.year 
            || messageLatest.seasonTitle !== messagePrevious.seasonTitle;

        if (!messageLatest.span) {
            var span = dojo.create("span", {className: "msg", innerHTML: messageLatest.text}, gameLog);

            if (messageLatest.type) {
                dojo.addClass(span, "type_" + messageLatest.type);
            }
            if (messageLatest.noBullet) {
                dojo.addClass(span, "noBullet");
            }
            messageLatest.span = span;
        }

        if (insertDateHeader) {
            //Calling msg will itself trigger another call to renderConsoleLog
            if (!messageLatest.year || !messageLatest.seasonTitle) {
                this.game.console.msg($I("ui.log.link"), "date", null, false);
            } else {
                this.game.console.msg($I("calendar.year.ext", [messageLatest.year, messageLatest.seasonTitle]), "date", null, false);
            }
        }

        if (messageLatest.type === "date") {
            dojo.place(messageLatest.span, gameLog, "first");
            //Skip the housekeeping logic because the function-call stack contains
            // another instance of renderConsoleLog that will take care of it for us.
            //At the moment, the last message in the log is the one we wanted to create--
            // it hasn't been dojo.place'd in its proper spot yet.
            return;
        }
        //------------ else: non-date, non-header messages ------------

        //Place current message immediately below the date header.
        dojo.place(messageLatest.span, gameLog, 1);

        //Destroy child nodes if there are too many.
        while (gameLog.childNodes.length > _console.maxMessages) {
            dojo.destroy(gameLog.lastChild);
        }

        //fade message spans as they get closer to being removed and replaced
        var spans = dojo.query("span", gameLog);
        var fadeCount = this.logMessagesToFade + 1; //add one so the last line is still barely visible
        var fadeStart = _console.maxMessages - fadeCount;
        var fadeInterval = 1 / fadeCount;

        for (var i = fadeStart + 1; i < spans.length; i++) {
            dojo.style(spans[i], "opacity", (1 - (i - fadeStart) * fadeInterval));
        }
    },

    notifyLogEvent: function(logmsg) {
        // do nothing
    },

    saveExport: function(encodedData, rawData) {
        var is_chrome = /*window.chrome*/ true;
        if (is_chrome){
            $("#exportDiv").show();
            $("#exportData").val(encodedData);
            $("#exportData").select();
        } else {
            window.prompt($I("general.copy.to.clipboard.prompt"), encodedData);
        }
    },

    confirm: function(title, msg, callbackOk, callbackCancel) {
        if (window.confirm(msg)) {
            callbackOk.apply(window);
        } else if (callbackCancel != undefined) {
            callbackCancel.apply(window);
        }
    },

    prompt: function(title, defaultValue, callbackOk) {
        var result = window.prompt(title, defaultValue);
        callbackOk.call(window, result);
    },

    //TODO: add dialog and close/bind events
    showDialog: function(id){
        var container = $("#" + id);
        container.show();

        $(".close", container).click(function(){
            $(".close", container).unbind();
            container.hide();
        });
    },

    displayAppDialog: function(){
        this.showDialog("appDiv");
    },

    /* Energy monitor: seasonal production/consumption history, one point per season.
       The log itself lives on the calendar (it owns seasons and save/load). */
    openEnergyMonitor: function(){
        if (!this.energyMonitorCanvas){
            var self = this;
            this.energyMonitorView = { years: 5, endYear: null };

            var div = dojo.create("div", {
                id: "energyMonitorDiv", className: "dialog energy-monitor", style: {display: "none"}
            }, document.getElementById("gamePageContainer") || document.body);
            dojo.create("a", {
                className: "close", href: "#", innerHTML: $I("ui.close"),
                style: {position: "absolute", top: "10px", right: "15px"}
            }, div);
            dojo.create("div", {className: "energy-monitor-title", innerHTML: $I("ui.energyMonitor.title")}, div);

            var controls = dojo.create("div", {className: "energy-monitor-controls"}, div);
            var prev = dojo.create("a", {href: "#", className: "link", innerHTML: "\u25C0"}, controls);
            this.energyMonitorRange = dojo.create("span", {className: "energy-monitor-range"}, controls);
            var next = dojo.create("a", {href: "#", className: "link", innerHTML: "\u25B6"}, controls);
            this.energyMonitorYears = dojo.create("select", null, controls);
            [1, 2, 5, 10, 20].forEach(function(n){
                dojo.create("option", {value: n, innerHTML: $I("ui.energyMonitor.years", [n])}, self.energyMonitorYears);
            });

            dojo.create("div", {className: "energy-monitor-legend", innerHTML:
                "<span class='prod'>" + $I("ui.energyMonitor.production") + "</span>" +
                "<span class='cons'>" + $I("ui.energyMonitor.consumption") + "</span>" +
                "<span class='cold'>" + $I("ui.energyMonitor.cold") + "</span>" +
                "<span class='warm'>" + $I("ui.energyMonitor.warm") + "</span>"}, div);
            this.energyMonitorCanvas = dojo.create("canvas", {width: 660, height: 260}, div);
            this.energyMonitorInfo = dojo.create("div", {className: "energy-monitor-info"}, div);

            dojo.connect(prev, "onclick", function(e){ e.preventDefault(); self.energyMonitorView.endYear--; self.renderEnergyMonitor(); });
            dojo.connect(next, "onclick", function(e){ e.preventDefault(); self.energyMonitorView.endYear++; self.renderEnergyMonitor(); });
            dojo.connect(this.energyMonitorYears, "onchange", function(e){ self.energyMonitorView.years = parseInt(e.target.value, 10); self.renderEnergyMonitor(); });
            dojo.connect(this.energyMonitorCanvas, "onmousemove", function(e){ self.hoverEnergyMonitor(e); });
        }
        this.renderEnergyMonitor();
        this.showDialog("energyMonitorDiv");
    },

    //seasons of the selected years, clamped to what was actually logged
    energyMonitorPoints: function(){
        var log = this.game.calendar.energyLog;
        var view = this.energyMonitorView;
        if (!log.length){
            return [];
        }
        var lastYear = log[log.length - 1].y;
        if (view.endYear === null || view.endYear > lastYear){
            view.endYear = lastYear;
        }
        if (view.endYear < log[0].y){
            view.endYear = log[0].y;
        }
        var startYear = Math.max(log[0].y, view.endYear - view.years + 1);
        var points = [];
        for (var i = 0; i < log.length; i++){
            if (log[i].y >= startYear && log[i].y <= view.endYear){
                points.push(log[i]);
            }
        }
        this.energyMonitorRange.innerHTML = $I("ui.energyMonitor.range", [startYear, view.endYear]);
        this.energyMonitorYears.value = view.years;
        return points;
    },

    renderEnergyMonitor: function(){
        var points = this.energyMonitorPoints();
        this.energyMonitorInfo.innerHTML = points.length ? "" : $I("ui.energyMonitor.empty");
        this.drawEnergyMonitor(points);
    },

    drawEnergyMonitor: function(points){
        var canvas = this.energyMonitorCanvas;
        var ctx = canvas.getContext("2d");
        var W = canvas.width, H = canvas.height;
        var padL = 56, padR = 10, padT = 12, padB = 40;
        var plotW = W - padL - padR, plotH = H - padT - padB;

        ctx.clearRect(0, 0, W, H);
        if (!points.length){
            return;
        }

        var max = 1;
        for (var i = 0; i < points.length; i++){
            max = Math.max(max, points[i].p, points[i].c);
        }
        max *= 1.1;

        var x = function(idx){ return points.length === 1 ? padL + plotW / 2 : padL + plotW * idx / (points.length - 1); };
        var y = function(val){ return padT + plotH - plotH * val / max; };
        this.energyMonitorLayout = {padL: padL, plotW: plotW, points: points};

        ctx.font = "11px sans-serif";
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#8a8a8a";
        for (var g = 0; g <= 4; g++){
            var gv = max * g / 4, gy = y(gv);
            ctx.strokeStyle = "rgba(128,128,128,0.2)";
            ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(W - padR, gy); ctx.stroke();
            ctx.fillText(Math.round(gv / 10) * 10 + $I("unit.watt"), padL - 6, gy);
        }

        //year separators and labels, one label per run of seasons
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        var segStart = 0;
        for (var k = 1; k <= points.length; k++){
            if (k === points.length || points[k].y !== points[segStart].y){
                if (segStart > 0){
                    var sx = x(segStart);
                    ctx.strokeStyle = "rgba(128,128,128,0.45)";
                    ctx.setLineDash([3, 3]);
                    ctx.beginPath(); ctx.moveTo(sx, padT); ctx.lineTo(sx, padT + plotH); ctx.stroke();
                    ctx.setLineDash([]);
                }
                ctx.fillStyle = "#8a8a8a";
                ctx.fillText(points[segStart].y, (x(segStart) + x(k - 1)) / 2, H - padB + 20);
                segStart = k;
            }
        }

        //season letters and weather dot
        for (var m = 0; m < points.length; m++){
            var season = this.game.calendar.seasons[points[m].s];
            ctx.fillStyle = "#8a8a8a";
            ctx.fillText(season ? season.shortTitle : "", x(m), H - padB + 5);
            if (points[m].w){
                ctx.beginPath();
                ctx.arc(x(m), H - 8, 3, 0, Math.PI * 2);
                ctx.fillStyle = points[m].w === "cold" ? "#4aa3ff" : "#ff9a3c";
                ctx.fill();
            }
        }

        var drawSeries = function(key, color){
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (var n = 0; n < points.length; n++){
                if (n === 0){ ctx.moveTo(x(n), y(points[n][key])); } else { ctx.lineTo(x(n), y(points[n][key])); }
            }
            ctx.stroke();
            ctx.fillStyle = color;
            for (var n2 = 0; n2 < points.length; n2++){
                ctx.beginPath();
                ctx.arc(x(n2), y(points[n2][key]), 2, 0, Math.PI * 2);
                ctx.fill();
            }
        };
        drawSeries("p", "#4caf50");
        drawSeries("c", "#e05252");
    },

    hoverEnergyMonitor: function(e){
        var layout = this.energyMonitorLayout;
        if (!layout || !layout.points.length){
            return;
        }
        var rect = this.energyMonitorCanvas.getBoundingClientRect();
        var mx = (e.clientX - rect.left) * this.energyMonitorCanvas.width / rect.width;
        var idx = Math.round((mx - layout.padL) / layout.plotW * (layout.points.length - 1));
        idx = Math.max(0, Math.min(layout.points.length - 1, idx));

        var point = layout.points[idx];
        var season = this.game.calendar.seasons[point.s];
        this.energyMonitorInfo.innerHTML = season.title + " " + point.y +
            (point.w ? " (" + $I(point.w === "cold" ? "ui.energyMonitor.cold" : "ui.energyMonitor.warm") + ")" : "") +
            " &mdash; " + $I("ui.energyMonitor.production") + ": " + point.p + $I("unit.watt") +
            " / " + $I("ui.energyMonitor.consumption") + ": " + point.c + $I("unit.watt");
    },

    load: function() {
        // swap to bonfire if the current tab is not visible
        var tabs = this.game.tabs;
        for (var i = 0; i < tabs.length; i++){
            var tab = tabs[i];
            if (this.activeTabId == tab.tabId){
                if (!tab.visible){
                    this.activeTabId = tabs[0].tabId;
                }
                break;
            }
        }
        this.game.telemetry.logRouteChange(this.activeTabId);

        var uiData = LCstorage["com.nuclearunicorn.kittengame.ui"];
        try {
            uiData = uiData ? JSON.parse(uiData) : {};

            this.fontSize = uiData.fontSize || 16;
            this.isCenter = uiData.isCenter || false;
        } catch (ex) {
            console.error("unable to load ui data", ex);
        }
        this.updateFontSize();
        this.updateCenter();
    },

    save: function(){
        LCstorage["com.nuclearunicorn.kittengame.ui"] = JSON.stringify({
           fontSize: this.fontSize,
           isCenter: this.isCenter,
           theme: this.game.colorScheme
        });
    },

    updateCenter: function(){
        if (this.isCenter) {
            $("#game").addClass("centered");
            $("#toggleCenterIcon").removeClass("right");
            $("#toggleCenterIcon").addClass("left");
        } else {
            $("#game").removeClass("centered");
            $("#toggleCenterIcon").removeClass("left");
            $("#toggleCenterIcon").addClass("right");
        }

    },

    toggleCenter: function(){
        this.isCenter = !this.isCenter;
        this.updateCenter();
    },

    isEffectMultiplierEnabled: function(){
        //console.log(this.keyStates);
        return this.keyStates.shiftKey;
    },

    checkForUpdates: function(){
        var self = this;
        if (navigator.onLine === false) {
            return;
        }
        var now = Date.now();
        
        $.getJSON("build.version.json?=" + now).then(function(json){
            var buildRevision = json.buildRevision;
            
            if (buildRevision > self.game.telemetry.buildRevision){
                $("#newVersion").toggle(true);
            }
        });
    }

});
