/* global

    test,
    expect,
    game,
    LCstorage
*/


beforeEach(() => {
    global.gamePage = global.game = new com.nuclearunicorn.game.ui.GamePage();
    global.newrelic = {
        addPageAction: jest.fn(),
        addRelease: jest.fn(),
        setCustomAttribute: jest.fn(),
        setErrorHandler: jest.fn()
    }

    //TODO: use special UI system specifically for unit tests
    game.setUI(new classes.ui.UISystem("gameContainerId"));

    //TODO: this seems to be mandatory to set up some internal props like build.meta.val/on and stuff
    //We need to make it a part of our default initialization
    game.resetState();
});

afterEach(() => {
    jest.clearAllMocks();
});

test("basic sanity check, game must load hoglasave without crashing", () => {
    let hoglasave = require("./res/save.js");
    LCstorage["com.nuclearunicorn.kittengame.savedata"] = hoglasave;

    let loadResult = game.load();
    expect(loadResult).toBe(true);
    game.resetState(); // drop state to avoid messing up future tests
});

// HELPER FUNCTIONS TO REDUCE BOILERPLATE
/**
 * NOTE: Requires some resources to be available beforehead
 * 
 * @param {*} id 
 * @param {*} val 
 */
const _build = (id, val) => {
    //TODO:  extract controller logic from bld.undo to getController
    let controller = new classes.ui.btn.BuildingBtnModernController(game);
    let model = controller.fetchModel({
        key: id,
        building: id
    });
    controller.build(model, val);
};

const _get = (id) => {
    let controller = new classes.ui.btn.StagingBldBtnController(game);
    let model = controller.fetchModel({
        key: id,
        building: id
    });
    return model;
}

test("New kittens save seed-generated attributes by seed", () => {
    game.village.sim.addKitten();

    let kitten = game.village.sim.kittens[0];
    let generatedAttributes = {
        name: kitten.name,
        surname: kitten.surname,
        age: kitten.age,
        trait: kitten.trait.name,
        color: kitten.color,
        variety: kitten.variety,
        rarity: kitten.rarity
    };
    kitten.job = "woodcutter";
    kitten.skills.woodcutter = 100;
    kitten.exp = 25;
    kitten.rank = 1;
    kitten.favorite = true;

    expect(kitten.seed).toBeGreaterThanOrEqual(0);
    expect(kitten.seed).toBeLessThanOrEqual(999999);

    let saveData = kitten.save(true, game.village.jobNames);

    expect(saveData.seed).toBe(kitten.seed);
	// this is currently still present for backwards compatibility
    expect(saveData.ssn).toBeDefined();

    expect(saveData.name).toBeUndefined();
    expect(saveData.surname).toBeUndefined();

    let loadedKitten = new com.nuclearunicorn.game.village.Kitten();
    loadedKitten.load(saveData, game.village.jobNames);

    expect(loadedKitten.name).toBe(generatedAttributes.name);
    expect(loadedKitten.surname).toBe(generatedAttributes.surname);
    expect(loadedKitten.age).toBe(generatedAttributes.age);
    expect(loadedKitten.trait.name).toBe(generatedAttributes.trait);
    expect(loadedKitten.color).toBe(generatedAttributes.color);
    expect(loadedKitten.variety).toBe(generatedAttributes.variety);
    expect(loadedKitten.rarity).toBe(generatedAttributes.rarity);
    expect(loadedKitten.job).toBe("woodcutter");
    expect(loadedKitten.skills.woodcutter).toBe(100);
    expect(loadedKitten.exp).toBe(25);
    expect(loadedKitten.rank).toBe(1);
    expect(loadedKitten.favorite).toBe(true);
});

test("Seedless kittens save and load generated attributes directly", () => {
    let kitten = new com.nuclearunicorn.game.village.Kitten();
    kitten.seed = null;
    kitten.name = "Legacy";
    kitten.surname = "Kitten";
    kitten.age = 42;
    kitten.trait = kitten.traits[2];
    kitten.color = 5;
    kitten.variety = 3;
    kitten.rarity = 2;

    let saveData = kitten.save(false, game.village.jobNames);

    expect(saveData.seed).toBeUndefined();
    expect(saveData.name).toBe("Legacy");
    expect(saveData.surname).toBe("Kitten");
    expect(saveData.age).toBe(42);
    expect(saveData.trait.name).toBe("engineer");
    expect(saveData.color).toBe(5);
    expect(saveData.variety).toBe(3);
    expect(saveData.rarity).toBe(2);

    let loadedKitten = new com.nuclearunicorn.game.village.Kitten(123456);
    loadedKitten.load(saveData, game.village.jobNames);

    expect(loadedKitten.seed).toBe(null);
    expect(loadedKitten.name).toBe("Legacy");
    expect(loadedKitten.surname).toBe("Kitten");
    expect(loadedKitten.age).toBe(42);
    expect(loadedKitten.trait.name).toBe("engineer");
    expect(loadedKitten.color).toBe(5);
    expect(loadedKitten.variety).toBe(3);
    expect(loadedKitten.rarity).toBe(2);
});

//----------------------------------
//  Basic building and unlocks
//  Effects and metadata processing
//----------------------------------

test("Building metadata effects should be correctly extracted", () => {

    game.resPool.get("wood").value = 10000;
    game.resPool.get("minerals").value = 10000;
    game.resPool.get("iron").value = 10000;


    _build("lumberMill", 10);

    //updating cached effects should correctly update bld metadata
    game.bld.updateEffectCached();
    var bld = game.bld.getBuildingExt("lumberMill");
    expect(bld.meta.val).toBe(10);
    expect(game.getEffect("woodRatio")).toBe(1);

    //other managers should not interfere with effect calculation of game.bld
    game.updateCaches();
    expect(game.getEffect("woodRatio")).toBe(1);

    //let bldMeta = game.bld.get("lumberMill");
    //TODO: bldMeta effects seems to be polluted with unnecessery stuff, let's clean it up
});

//--------------------------------
//      Basic faith stuff
//--------------------------------
test("Faith praising should correctly discard faith resoruce and update religion.faith", () => {
    game.resPool.get("faith").value = 1000;
    game.religion.praise();

    expect(game.resPool.get("faith").value).toBe( 0.0001);
    expect(game.religion.faith).toBe(1000);
});


//--------------------------------
//      Ecology tests
//--------------------------------
test("Pollution values must be sane", () => {
    //TODO: please add other effects there

    var bld = game.bld;
    var POL_LBASE = bld.getPollutionLevelBase();

    expect(POL_LBASE).toBeGreaterThanOrEqual(100000);

    bld.cathPollution = 100000;
    bld.update();

    let effects = bld.pollutionEffects;
    expect(effects["catnipPollutionRatio"]).toBe(0);
    expect(effects["pollutionHappines"]).toBe(0);

    //----------------------
    //level 0.5
    //----------------------

    bld.cathPollution = POL_LBASE/2;
    bld.update();
    expect(bld.getPollutionLevel()).toBe(0);
    expect(effects["catnipPollutionRatio"]).toBeGreaterThanOrEqual(-0.1);
    expect(effects["pollutionHappines"]).toBe(0);

    //----------------------
    //~lvl 1
    //----------------------
    bld.cathPollution = POL_LBASE;
    bld.update();
    expect(bld.getPollutionLevel()).toBe(1);
    expect(effects["catnipPollutionRatio"]).toBeGreaterThanOrEqual(-0.2);
    expect(effects["pollutionHappines"]).toBe(0);

    //----------------------
    //  level 1.5
    //----------------------
    bld.cathPollution = POL_LBASE * 10 / 2;
    bld.update();
    expect(bld.getPollutionLevel()).toBe(1);
    expect(effects["catnipPollutionRatio"]).toBeGreaterThanOrEqual(-0.225);
    expect(effects["pollutionHappines"]).toBe(-0);  //wtf

    //1.75
    bld.cathPollution = POL_LBASE * 10 * 0.75;
    bld.update();
    expect(bld.getPollutionLevel()).toBe(1);
    expect(effects["pollutionHappines"]).toBeGreaterThanOrEqual(-10);  //wtf

    //1.99
    //edge cases for high pollution/happiness
    bld.cathPollution = 95574995;
    bld.update();
    expect(bld.getPollutionLevel()).toBe(1);
    expect(effects["pollutionHappines"]).toBeGreaterThanOrEqual(-15);
    expect(effects["pollutionArrivalSlowdown"]).toBe(0);

    //----------------------
    //~lvl 2
    //----------------------
    bld.cathPollution = POL_LBASE * 10;
    bld.update();
    expect(bld.getPollutionLevel()).toBe(2);
    expect(effects["catnipPollutionRatio"]).toBeGreaterThanOrEqual(-0.25);
    expect(effects["pollutionHappines"]).toBeGreaterThanOrEqual(-20);
    expect(effects["pollutionArrivalSlowdown"]).toBe(0);

    //----------------------
    //~lvl 3
    //----------------------
    bld.cathPollution = POL_LBASE * 100;
    bld.update();
    expect(bld.getPollutionLevel()).toBe(3);
    expect(effects["catnipPollutionRatio"]).toBeGreaterThanOrEqual(-0.275);
    expect(effects["pollutionHappines"]).toBeGreaterThanOrEqual(-25);
    expect(effects["pollutionArrivalSlowdown"]).toBeLessThanOrEqual(10);

    //----------------------
    //~lvl 4
    //----------------------
    bld.cathPollution = POL_LBASE * 1000;
    bld.update();
    expect(bld.getPollutionLevel()).toBe(4);
    expect(effects["catnipPollutionRatio"]).toBeGreaterThanOrEqual(-0.3);
    expect(effects["pollutionHappines"]).toBeGreaterThanOrEqual(-30);
    expect(effects["pollutionArrivalSlowdown"]).toBeLessThanOrEqual(12);
    expect(effects["solarRevolutionPollution"]).toBe(-0);

     //----------------------
    //~lvl 4.9999999999
    //----------------------
    bld.cathPollution = POL_LBASE * 1000 * 100;
    bld.update();
    expect(bld.getPollutionLevel()).toBe(6);
    expect(effects["catnipPollutionRatio"]).toBeGreaterThanOrEqual(-0.35);
    expect(effects["pollutionHappines"]).toBeGreaterThanOrEqual(-35);
    expect(effects["pollutionArrivalSlowdown"]).toBeLessThanOrEqual(15);
    expect(effects["solarRevolutionPollution"]).toBeLessThanOrEqual(-1); //should never be > -1

});

//--------------------------------
//      Reset test
//--------------------------------
test("Reset should assign a correct ammount of paragon and preserve certain upgrades", () => {
    //========= GENERAL RESET AND PARAGON ============
    game.resPool.get("faith").value = 100000;
    _build("hut", 100);

    for (let i = 0; i < 100; i++){
        game.village.sim.addKitten();
    }

    game.updateModel();

    expect(game.village.sim.kittens.length).toBe(100);
    var saveData = game._resetInternal();

    //TODO: whatever assertions we want to do over save data
    expect(saveData.resources.length).toBe(1);
    expect(saveData.resources[0].name).toBe("paragon");
    expect(saveData.resources[0].value).toBe(30);

    game.load();
    expect(game.resPool.get("paragon").value).toBe(30);
    //TBD: please add more reset test cases there


    //========= HOLY GENOCIDE ==================
    game.religion.getTU("holyGenocide").val = 2;
    game.religion.getTU("holyGenocide").on = 2;

    expect(game.religion.activeHolyGenocide).toBe(0);
    expect(game.getEffect("maxKittensRatio")).toBe(0);

    var saveData = game._resetInternal();
    expect(saveData.religion.activeHolyGenocide).toBe(2);
    game.load();

    game.globalEffectsCached = {};

    _build("hut", 100);
    for (let i = 0; i < 100; i++){
        game.village.sim.addKitten();
    }

    game.updateModel();
    game.updateCaches();

    //-------- test effects scaling on population ---------
    game.village.sim.assignJob("woodcutter", 100);
    game.updateResources();

    let hgProduction = game.getResourcePerTick("wood");
    let baselineProduction = game.village.getResProduction()["wood"];


    //HG-boosted production should be reasonably high, but not too high (25%, ~= of expected 0.02 * 10 bonus)
    expect(hgProduction).toBeGreaterThanOrEqual(0);
    expect(hgProduction).toBeGreaterThanOrEqual(baselineProduction);

    //do not forget to include paragon
    let paragonProductionRatio = game.prestige.getParagonProductionRatio();
    expect(hgProduction).toBeLessThanOrEqual(baselineProduction * (1 + paragonProductionRatio) * 100);
    //-----------------------------------------------------

    expect(game.religion.getTU("holyGenocide").val).toBe(2);
    expect(game.getEffect("maxKittensRatio")).toBe(-0.02);
    expect(game.getEffect("simScalingRatio")).toBe(0.04);
    //game.village.maxKittensRatioApplied = true;
    //expect(game.resPool.get("kittens").maxValue).toBe(1);

    var saveData = game._resetInternal();
    game.load();

    expect(game.resPool.get("paragon").value).toBe(64);

    //TODO: test on all ranges of HG, including 0, 10, 100, 1K and 4K, use helper function to set up HG vals
});

//--------------------------------
//      Reset test
//--------------------------------
test("Safe infinity tests", () => {
    // -------- toDisplaySeconds ---------
    const tdsVector = [
        [55,     "55$unit.s$"],
        [100000, "1$unit.d$ 3$unit.h$ 46$unit.m$ 40$unit.s$"],
        [-5,     "0$unit.s$"], // clamp at zero
        [1e20,   "3.17T$unit.y$"], // above a certain number of years, don't calculate days anymore
        [1e308,  "3.17QWWM$unit.y$"], // should at least be accurate to the correct order of magnitude
        [2e308,  "&infin;"]
    ]
    for (const [seconds,display] of tdsVector) {
        expect(game.toDisplaySeconds(seconds)).toBe(display);
    }

    // we'd like a test of _resetInternal here
    // it should do a reset with some chronospheres and
    // somehow manage to test that resources work out???
    // maybe we can just do the reserves step?

    // -------- (Inverse) Unlimited Diminishing Returns --------
    oldUDR = function(value, stripe) {
        return (Math.sqrt(1 + 8 * value / stripe) - 1) / 2;
    };
    oldIUDR = function(value, stripe) {
        return value * (value + 1) * stripe / 2;
    };

    const udrVector = [0, 10, 100, 1e9, 1e100, 1e307, Infinity];
    const stripe = 75;
    for (const tv of udrVector) {
        expect(game.getUnlimitedDR(tv,stripe)).toBe(oldUDR(tv,stripe));
        expect(game.getInverseUnlimitedDR(tv,stripe)).toBe(oldIUDR(tv,stripe));
    }
    const nearlyInfinity = [5e307, 1e308, 1.7e308];
    for (const tv of nearlyInfinity) {
        expect(game.getUnlimitedDR(tv,stripe)).toBeLessThan(Math.sqrt(Number.MAX_VALUE));
        expect(game.getUnlimitedDR(tv,stripe)).toBeGreaterThan(Math.sqrt(1e150));
    }
    const halfInfinity = [1e150, 5e151, 7e152, 2e153];
    for (const tv of halfInfinity) {
        expect(game.getInverseUnlimitedDR(tv,stripe)).toBeLessThan(Number.MAX_VALUE);
        expect(game.getInverseUnlimitedDR(tv,stripe)).toBeGreaterThan(1e300);
    }

    // -------- buyBcoin / sellBcoin --------
    let reserves = new classes.reserveMan(game);
    const price = game.calendar.getCryptoPrice();
    const chronoVector = [
        [2e6/price,   2e6,   2e6*price],
        [4e12/price,  4e12,  4e12*price],
        [7e153/price, 7e153, 7e153*price],
        [1e308/price, 1e308, Number.MAX_VALUE],
    ];
    game.workshop.unlock("fluxCondensator");
    for (const [low,tv,high] of chronoVector) {
        game.resPool.get("relic").value = tv;
        game.resPool.get("blackcoin").value = 0;
        game.diplomacy.buyBcoin();
        expect(game.resPool.get("blackcoin").value).toBe(low);
        game.diplomacy.sellBcoin();
        expect(game.resPool.get("relic").value).toBe(low*price);

        game.resPool.get("relic").value = 0;
        game.resPool.get("blackcoin").value = tv;
        game.diplomacy.sellBcoin();
        expect(game.resPool.get("relic").value).toBe(high);
        game.diplomacy.buyBcoin();
        expect(game.resPool.get("blackcoin").value).toBe(high/price);
    }

    // -------- faith, worship, and epiphany --------
    const faithVector = [
        [777, 777*2],
        [1e21, 1e21*2],
        [1e300, 1e300*2],
        [1e308, Number.MAX_VALUE],
    ];
    expect(game.religion.getApocryphaBonus()).toBe(0); // sanity checking
    for (const [f,w] of faithVector) {
        game.resPool.get("faith").value = f;
        game.religion.praise();
        game.resPool.get("faith").value = f;
        game.religion.praise();
        expect(game.religion.faith).toBe(w); // game.religion.faith is "worship"
    }
    const epiphanyVector = [
        [777,   1e9,   777 * 1e3],
        [1e21,  1e12,  1e21 * 1e6],
        [1e200, 1e100, 1e200 * 1e94],
        [1e300, 1e15,  Number.MAX_VALUE],
        [1e306, 1e9,   Number.MAX_VALUE],
    ];
    expect(game.religion.faithRatio).toBe(0); // epiphany, sanity checking
    expect(game.religion.transcendenceTier).toBe(0); // sanity checking
    for (const [w,bonus,e] of epiphanyVector) {
        game.religion.faith = w;
        game.religion.resetFaith(bonus, false);
        expect(game.religion.faithRatio).toBe(e); // game.religion.faithRatio is "epiphany"
        game.religion.faithRatio = 0; // clean up for next loop
    }

    // -------- basic resources code --------
    const resourceVector = [
        ["catnip", 1000, 2000, false, 3000],
        ["catnip", 2000, 4000, false, 5000], // initial cap
        ["catnip", 1e308, 4000, false, 1e308],
        ["catnip", 2000, 1e308, false, 5000],
        ["catnip", 1e308, 1e308, false, 1e308],
        ["catnip", Infinity, 4000, false, Number.MAX_VALUE],
        ["catnip", 2000, Infinity, false, 5000],
        ["catnip", 2000, Infinity, true, Number.MAX_VALUE],
        ["catnip", 1e308, 1e308, true, Number.MAX_VALUE],

        ["beam", 1000, 2000, false, 3000],
        ["beam", 2000, 4000, false, 6000],
        ["beam", 1e308, 4000, false, 1e308], // rounding
        ["beam", 2000, 1e308, false, 1e308],
        ["beam", 1e308, 1e308, false, Number.MAX_VALUE],
        ["beam", Infinity, 4000, false, Number.MAX_VALUE],
        ["beam", 2000, Infinity, false, Number.MAX_VALUE],
        ["beam", 2000, Infinity, true, Number.MAX_VALUE],
        ["beam", 1e308, 1e308, true, Number.MAX_VALUE],
    ];
    game.updateCaches(); // update resource limits: effectBase -> catnipMax
    expect(game.getEffect("catnipMax")).toBe(5000);
    game.resPool.update(); // update resource limits: catnipMax -> catnip.maxValue
    expect(game.resPool.get("catnip").maxValue).toBe(5000);
    for (const [resName,before,add,noLimit,after] of resourceVector) {
        const res = game.resPool.get(resName);
        res.value = before
        expect(res.value).toBe(before);
        game.resPool.addRes(res, add, true, noLimit);
        expect(res.value).toBe(after);
        res.value = 0; // clear for future
    }

    // -------- storage limits --------
    const priceVector = [
        [[{name:"catnip", val:4000}], false],
        [[{name:"catnip", val:6000}], true],
        [[{name:"catnip", val:Infinity}], true],
        [[{name:"beam", val:6000}], false],
        [[{name:"beam", val:1e308}], false],
        [[{name:"beam", val:Number.MAX_VALUE}], false],
        [[{name:"beam", val:Infinity}], true],
    ]
    for (const [price,limited] of priceVector) {
        expect(game.resPool.isStorageLimited(price)).toBe(limited);
    }

    // We perhaps should test the changes to game.resPool.update(), but that
    // code shouldn't actually do anything, because it's not possible to get
    // resource limits up past P, even with endgame tech.
});

test("Test NR calls", () => {
    game.heartbeat();
    expect(newrelic.addPageAction).toHaveBeenCalledWith("heartbeat", expect.any(Object));
    expect(newrelic.addPageAction).toHaveBeenCalledTimes(1);

    jest.clearAllMocks();
    game.opts.disableTelemetry = true;
    game.heartbeat();
    expect(newrelic.addPageAction).toHaveBeenCalledTimes(0);
});

//--------------------------------
//      Map test
//--------------------------------
test("Explored biomes should update effects", () => {

    var plainsBiome = game.village.getBiome("plains");
    plainsBiome.val = 1;
    plainsBiome.on = 1;
    game.updateCaches();
    //expect(game.globalEffectsCached["catnipRatio"]).toBe(0.01);
    expect(game.getEffect("catnipRatio")).toBe(0.01);

    //buildings effects and biomes should compound and not interfeer with each other

    var forestBiome = game.village.getBiome("forest");
    forestBiome.val = 10;
    forestBiome.on = 10;
    _build("lumberMill", 10);
    game.updateCaches();

    //expect(game.getEffect("woodRatio")).toBe(0.1);
});

test("Explored biome should produce rewards", () => {
    var plainsBiome = game.village.getBiome("plains");
    plainsBiome.val = 1;
    
    //check that obtained random reward is within base value +- width
    var rewardSpec = plainsBiome.rewards[0];

    var rewards = game.village.map.getBiomeRewards(plainsBiome);
    var amt = rewards["catnip"];

    /*
        _fuzzGainedAmount(width) is flaky and somethimes provides values outsie of [-width/2, width/2];
        This causes tests to be failing with edge cases like

        Expected: >= 181.4943400895315
        Received:    180.17599538566006

        We will adjust our gaps by 5% to keep sanity check in place
    */
    var fuzzBuffer = 0.95;
    expect(amt).toBeGreaterThanOrEqual(rewardSpec.value * (1 - rewardSpec.width ) * fuzzBuffer);
    expect(amt).toBeLessThanOrEqual(rewardSpec.value * (1 + rewardSpec.width ) * fuzzBuffer);

    plainsBiome.val = 2;
    var multiplier = Math.pow(plainsBiome.val, rewardSpec.multiplier | 1.2);

    var rewards = game.village.map.getBiomeRewards(plainsBiome);
    var amt = rewards["catnip"];
    expect(amt).toBeGreaterThanOrEqual(rewardSpec.value * (1 - rewardSpec.width ) * multiplier * fuzzBuffer);
    expect(amt).toBeLessThanOrEqual(rewardSpec.value * (1 + rewardSpec.width ) * multiplier * fuzzBuffer);
});

//--------------------------------
//      Queue
//--------------------------------

test("Queue should correctly add and remove items", () => {

    let queue = game.time.queue;
    let isRemoved;

    queue.update();
    expect(queue.cap).toBe(3);

    //simple add and remove operations should work and keep queue clear
    queue.addToQueue("field", "buildings", "N/A");
    expect(queue.queueItems.length).toBe(1); 
    expect(queue.queueLength()).toBe(1);

    isRemoved = queue.remove(0, 1);
    expect(queue.queueItems.length).toBe(0); 
    expect(queue.queueLength()).toBe(0);
    expect(isRemoved).toBe(true);

    //invalid removal indexes should not break anything
    isRemoved = queue.remove(1, 1);
    expect(isRemoved).toBe(false);

    //multiple items should stack into one queue entry
    queue.addToQueue("field", "buildings", "N/A");
    queue.addToQueue("field", "buildings", "N/A");
    queue.addToQueue("field", "buildings", "N/A");

    expect(queue.queueItems.length).toBe(1); 
    expect(queue.queueLength()).toBe(3);

    //can't build over the cap
    queue.addToQueue("pasture", "buildings", "N/A");
    expect(queue.queueItems.length).toBe(1);

    //ai cores should increase caps
    _build("aiCore", 10);
    game.bld.get("aiCore").on = 10;
    queue.update();

    //multiple entires of the same type should be allowed
    expect(queue.cap).toBe(13);
    queue.addToQueue("pasture", "buildings", "N/A");
    queue.addToQueue("field", "buildings", "N/A");
    expect(queue.queueItems.length).toBe(3);
    
    //sequential removals should decrement queue, and then clean items
    queue.remove(0, 1);
    expect(queue.queueItems.length).toBe(3);
    queue.remove(0, 1);
    expect(queue.queueItems.length).toBe(3);
    queue.remove(0, 1);
    expect(queue.queueItems.length).toBe(2);

    /**
     * queue content: 
      [{ name: 'pasture', type: 'buildings', label: 'N/A' },
      { name: 'field', type: 'buildings', label: 'N/A' } ]
     */

    //test shift key option
    queue.addToQueue("field", "buildings", "N/A", { shiftKey: true } /*all available*/);
    expect(queue.queueLength()).toBe(13);
    expect(queue.queueItems.length).toBe(2);

    //console.error(queue.queueItems);
    expect(queue.queueItems[1].value).toBe(12);
});

test("Queue should correctly skip one-time purchases if already bought", () => {
    let queue = game.time.queue;

    //The queue should skip techs that are already researched:
    game.science.get("calendar").researched = true;
    game.resPool.get("science").value = 30; //Enough to purchase the Calendar tech.
    queue.addToQueue("calendar", "tech", "N/A");
    expect(queue.queueLength()).toBe(1);
    queue.update();
    expect(queue.queueLength()).toBe(0);
    expect(game.resPool.get("science").value).toBe(30); //We didn't spend any science because we skipped the item

    //The queue should skip both researched & blocked policies:
    game.science.getPolicy("liberty").researched = true;
    game.science.getPolicy("tradition").blocked = true;
    game.resPool.get("culture").value = 150; //Enough to purchase either policy.
    queue.addToQueue("liberty", "policies", "N/A");
    queue.addToQueue("tradition", "policies", "N/A");
    expect(queue.queueLength()).toBe(2);
    //QoL queue is parallel: everything affordable/skippable goes in a single tick
    queue.update();
    expect(queue.queueLength()).toBe(0);
    expect(game.resPool.get("culture").value).toBe(150);

    //Without QoL the queue is sequential: one entry per tick
    game.opts.enableQoL = false;
    queue.addToQueue("liberty", "policies", "N/A");
    queue.addToQueue("tradition", "policies", "N/A");
    expect(queue.queueLength()).toBe(2);
    queue.update();
    expect(queue.queueLength()).toBe(1);
    queue.update();
    expect(queue.queueLength()).toBe(0);
    expect(game.resPool.get("culture").value).toBe(150);
    game.opts.enableQoL = true;
});

test("QoL parallel queue drops null entries instead of spinning forever", () => {
    let queue = game.time.queue;
    queue.queueItems = [null];
    queue.update(); //must terminate and remove the null entry
    expect(queue.queueItems.length).toBe(0);
});

test("Favorites whitelist blocks non-favorite purchases only", () => {
    const controller = new classes.ui.btn.BuildingBtnModernController(game);
    const model = controller.fetchModel({ key: "field", name: "field", building: "field" });
    const savedFavorites = game.favoriteItems;

    //nothing starred -> nothing is blocked
    game.favoriteItems = {};
    expect(controller.favoritesGuard(model)).toBe(null);

    //the starred item itself stays purchasable
    game.favoriteItems = { field: true };
    expect(controller.favoritesGuard(model)).toBe(null);

    //any other item is rejected before a single resource moves
    game.favoriteItems = { hut: true };
    expect(controller.favoritesGuard(model)).toEqual({ itemBought: false, reason: "not-enabled" });
    expect(controller.buyItem(model, null).reason).toBe("not-enabled");

    //...and the button must look disabled, otherwise the click is dropped without any feedback
    game.resPool.get("catnip").value = 1e9;
    controller.updateEnabled(model);
    expect(model.enabled).toBe(false);

    game.favoriteItems = {};
    controller.updateEnabled(model);
    expect(model.enabled).toBe(true);

    game.favoriteItems = savedFavorites;
});

test("Favorites list resolves starred items to their display labels", () => {
    const savedFavorites = game.favoriteItems;
    game.favoriteItems = { field: true, lizards: true, calendar: false, unknownThing: true };

    const list = game.getFavoriteList();
    const labels = {};
    list.forEach(item => { labels[item.key] = item.label; });

    expect(list.length).toBe(3);
    expect(labels.field).toBe(game.bld.get("field").label);
    expect(labels.lizards).toBe(game.diplomacy.get("lizards").title);
    expect(labels.unknownThing).toBe("unknownThing");

    game.favoriteItems = savedFavorites;
});

test("Consumption list reports recurring consumers and effective auto state", () => {
    const saved = {
        qol: game.opts.enableQoL,
        autoHunt: game.village.autoHunt,
        autoExplore: game.village.autoExplore,
        autoUpgradeHQ: game.village.autoUpgradeHQ
    };
    game.opts.enableQoL = true;
    game.village.autoHunt = true;
    game.village.autoExplore = false;
    game.village.autoUpgradeHQ = true;

    const rows = game.getResourceConsumers("manpower");
    const byLabel = {};
    rows.forEach(row => { byLabel[row.label] = row; });

    expect(byLabel[$I("ui.consumption.hunt")].auto).toBe(true);
    expect(byLabel[$I("ui.consumption.exploration")].auto).toBe(false);
    expect(byLabel[$I("ui.consumption.hq")].auto).toBe(true);
    expect(rows[0].auto).not.toBe(null); //automations are shown first

    //the QoL master switch disables every automation
    game.opts.enableQoL = false;
    const qolOffRows = game.getResourceConsumers("manpower");
    const hunt = qolOffRows.find(row => row.label === $I("ui.consumption.hunt"));
    expect(hunt.auto).toBe(false);

    expect(game.getResourceConsumers("unknownResource")).toEqual([]);

    game.opts.enableQoL = saved.qol;
    game.village.autoHunt = saved.autoHunt;
    game.village.autoExplore = saved.autoExplore;
    game.village.autoUpgradeHQ = saved.autoUpgradeHQ;
});

test("QoL parallel queue buys every affordable entry in one tick", () => {
    const queue = game.time.queue;
    const catnip = game.resPool.get("catnip");
    const field = game.bld.get("field");
    const saved = {
        val: field.val, on: field.on, unlocked: field.unlocked,
        catnip: catnip.value, favorites: game.favoriteItems, qol: game.opts.enableQoL
    };

    game.favoriteItems = {};   //the whitelist would refuse a non-favorite building
    field.unlocked = true;
    catnip.value = 1e12;       //way more than any field price
    game.opts.enableQoL = true;

    queue.addToQueue("field", "buildings", "N/A");
    queue.addToQueue("field", "buildings", "N/A"); //same name -> a group of2
    expect(queue.queueLength()).toBe(2);

    queue.update(); //one tick, both must go

    expect(queue.queueLength()).toBe(0);

    field.val = saved.val;
    field.on = saved.on;
    field.unlocked = saved.unlocked;
    catnip.value = saved.catnip;
    game.favoriteItems = saved.favorites;
    game.opts.enableQoL = saved.qol;
});

test("QoL auto trade: one batch per game day above half catpower, spending at most half max, and leaves undo alone", () => {
    const dip = game.diplomacy;
    const race = dip.get("lizards");
    race.unlocked = true;
    dip.autoTrades.lizards = true;
    game.opts.enableQoL = true;

    game.resPool.get("gold").value = 1e9;
    game.resPool.get("manpower").maxValue = 4000;
    game.resPool.get("manpower").value = 4000;
    game.resPool.get(race.buys[0].name).value = 1e9;

    const marker = { sentinel: true };
    game.undoChange = marker;

    const before = game.resPool.get("manpower").value;
    dip.update();
    //40 convoys of 50 catpower = half of 4000, instead of the old fixed 20
    expect(before - game.resPool.get("manpower").value).toBe(2000);
    expect(dip.autoTradeCooldown).toBe(game.calendar.ticksPerDay);
    expect(game.undoChange).toBe(marker); //the automation did not steal the undo slot

    const afterFirst = game.resPool.get("manpower").value;
    dip.update();
    expect(game.resPool.get("manpower").value).toBe(afterFirst); //cooldown blocks the second batch

    //at or below half catpower, no new batch is sent
    dip.autoTradeCooldown = 0;
    game.resPool.get("manpower").value = 2000;
    dip.update();
    expect(dip.autoTradeCooldown).toBe(0);
    expect(game.resPool.get("manpower").value).toBe(2000);
});

test("Legacy bldData favorites are migrated into game.favorites", () => {
    game.favoriteItems = {};
    game.bld.load({ bldData: { favoriteBuildings: ["hut"] }, buildings: [] });
    expect(game.hasFavorites()).toBe(true);
    expect(game.isFavorite("hut")).toBe(true);
});

test("QoL magneto automation: fills the energy gap only and never grows pollution", () => {
    const mag = game.bld.get("magneto");
    const res = game.resPool;
    const bld = game.bld;
    const step = 5 * res.getEnergyProductionRatio(); //W added by one magneto

    mag.unlocked = true;
    mag.val = 10;
    mag.on = 0;
    mag.isAutomationEnabled = true;
    game.opts.enableQoL = true;
    res.get("oil").value = 1000; //the oil check must not interfere below

    //--- pollution cannot absorb anything: the automation stands down, the player stays in manual
    bld.pollutionEffects.pollutionDissipationRatio = 0;
    bld.cathPollution = 0;
    mag.on = 4;
    game.upgrade({ buildings: ["magneto"] }); //sync the effects cache with `on`
    res.energyProd = 20;
    res.energyCons = 30;                      //a 30W deficit the automation refuses to touch
    mag.action(mag, game);
    expect(mag.on).toBe(4);

    //--- hysteresis: an activation only lands once the need held for a full game day
    bld.pollutionEffects.pollutionDissipationRatio = 0.01;
    bld.cathPollution = 1e9;
    res.energyProd = 20;
    res.energyCons = 30;                      //30W deficit, needs 6 magnétos
    game.calendar.day = 500;
    mag.autoPendingSinceDay = null;
    mag.action(mag, game);
    expect(mag.on).toBe(4);                   //still waiting

    game.calendar.day = 501;
    mag.action(mag, game);
    expect(mag.on).toBe(Math.floor(30 / step) + 1); //the day has passed: covered, strictly above zero

    //--- the other producers already cover the demand: magnétos must not add their own surplus
    res.energyProd = 100;
    res.energyCons = 30;
    mag.action(mag, game);
    expect(mag.on).toBe(0);

    //--- out of oil: the automation may not switch anything back on
    res.get("oil").value = 0;
    mag.on = 2;
    res.energyProd = 0;
    res.energyCons = 30;
    mag.action(mag, game);
    expect(mag.on).toBe(1);
});

test("QoL magneto automation hysteresis survives season rollover", () => {
    const mag = game.bld.get("magneto");
    const res = game.resPool;
    const bld = game.bld;

    mag.unlocked = true;
    mag.val = 10;
    mag.on = 0;
    mag.isAutomationEnabled = true;
    game.opts.enableQoL = true;
    res.get("oil").value = 1000;
    bld.pollutionEffects.pollutionDissipationRatio = 0.01;
    bld.cathPollution = 1e9;
    res.energyProd = 0;
    res.energyCons = 30;

    game.calendar.year = 0;
    game.calendar.season = 0;
    game.calendar.day = 99.5;
    mag.autoPendingSinceDay = null;
    mag.action(mag, game);
    expect(mag.on).toBe(0);

    //next season: the wait is measured in absolute days (pending 99.5, one day later = 100.5)
    game.calendar.season = 1;
    game.calendar.day = 0.4;
    mag.action(mag, game);
    expect(mag.on).toBe(0);

    game.calendar.day = 0.6;
    mag.action(mag, game);
    expect(mag.on).toBe(Math.floor(30 / (5 * res.getEnergyProductionRatio())) + 1);
});

test("QoL magneto A/Off link survives isAutomationEnabled stored as null", () => {
    const mag = game.bld.get("magneto");
    mag.val = 150;
    mag.isAutomationEnabled = null; //what resetStateStackable() leaves behind on every load
    game.opts.enableQoL = true;

    const controller = new classes.ui.btn.BuildingBtnModernController(game);
    const model = controller.fetchModel({ key: "magneto", name: "magneto", building: "magneto" });
    expect(model.toggleAutomationLink).toBeTruthy();
    expect(model.toggleAutomationLink.title).toBe("*"); //null reads as "off"

    //...and it stays hidden while QoL is off
    game.opts.enableQoL = false;
    const disabledModel = controller.fetchModel({ key: "magneto", name: "magneto", building: "magneto" });
    expect(disabledModel.toggleAutomationLink).toBeFalsy();
    game.opts.enableQoL = true;
});

test("QoL magneto automation: stops just before the tooltip reports worsening pollution", () => {
    const mag = game.bld.get("magneto");
    const res = game.resPool;
    const bld = game.bld;
    const step = 5 * res.getEnergyProductionRatio();

    mag.unlocked = true;
    mag.val = 10;
    mag.on = 0;
    mag.isAutomationEnabled = true;
    game.opts.enableQoL = true;
    res.get("oil").value = 1000;

    //only magnétos pollute: 5/tick each, no sink, the stock funds a budget of 25/tick
    bld.pollutionEffects.pollutionDissipationRatio = 1e-7;
    bld.cathPollution = 25e7;
    res.energyProd = 0;
    res.energyCons = 35; //energy on its own would want floor(35/step)+1 magnétos

    const energyTarget = Math.floor(35 / step) + 1;
    game.calendar.day = 500;
    mag.autoPendingSinceDay = null;
    mag.action(mag, game);              //hysteresis: waiting out the day
    expect(mag.on).toBe(0);

    game.calendar.day = 501;
    mag.action(mag, game);
    //eqPol(n) = 5e7*n against 1.5x the 2.5e8 stock: the 8th magneto crosses the line
    expect(mag.on).toBe(7);
    expect(mag.on).toBeLessThan(energyTarget); //pollution has priority over energy
});

test("QoL auto hunters sends one pack of 20 squads per tick while catpower allows", () => {
    const village = game.village;
    const manpower = game.resPool.get("manpower");

    game.opts.enableQoL = true;
    game.science.get("archery").researched = true;
    village.autoHunt = true;

    manpower.value = 5000;
    village.update();
    expect(manpower.value).toBe(5000 - 20 * 100);

    //a pack costs 2000: one catpower short of it and nothing is sent
    manpower.value = 1999;
    village.update();
    expect(manpower.value).toBe(1999);

    //the QoL master switch still gates it
    game.opts.enableQoL = false;
    manpower.value = 5000;
    village.update();
    expect(manpower.value).toBe(5000);

    //...and pacifism must never hunt
    game.opts.enableQoL = true;
    game.challenges.getChallenge("pacifism").active = true;
    manpower.value = 5000;
    village.update();
    expect(manpower.value).toBe(5000);
    game.challenges.getChallenge("pacifism").active = false;

    village.autoHunt = false;
});

test("QoL auto promote spends gold on eligible kittens only when enabled", () => {
    const village = game.village;
    game.village.sim.addKitten();
    const kitten = game.village.sim.kittens[0];
    kitten.rank = 0;
    kitten.exp = 500;
    village.leader = kitten;
    game.workshop.get("register").researched = true;
    game.resPool.get("gold").value = 1000;
    game.opts.enableQoL = true;
    village.autoPromote = true;

    village.update();
    expect(kitten.rank).toBe(1);
    expect(game.resPool.get("gold").value).toBe(975);

    game.opts.enableQoL = false;
    kitten.rank = 1;
    kitten.exp = 1000;
    game.resPool.get("gold").value = 1000;
    village.update();
    expect(kitten.rank).toBe(1);

    village.autoPromote = false;
    village.leader = null;
});

test("QoL auto upgrade HQ spends manpower at the button price only when enabled", () => {
    const village = game.village;
    game.opts.enableQoL = true;
    village.autoUpgradeHQ = true;
    game.resPool.get("manpower").value = 1000;
    village.map.hqLevel = 0;

    village.update();
    expect(village.map.hqLevel).toBe(1);
    expect(game.resPool.get("manpower").value).toBeCloseTo(750, 6);

    game.opts.enableQoL = false;
    game.resPool.get("manpower").value = 1000;
    village.update();
    expect(village.map.hqLevel).toBe(1);

    village.autoUpgradeHQ = false;
    village.map.hqLevel = 0;
});

test("energy monitor logs one average per season and keeps 20 years", () => {
    const cal = game.calendar;
    cal.resetState();
    cal.year = 5;
    cal.season = 1;
    cal.weather = "cold";
    cal.startEnergySample();
    game.resPool.energyProd = 100;
    game.resPool.energyCons = 40;
    cal.logEnergySample();
    cal.logEnergySample();
    cal.flushEnergySample();
    expect(cal.energyLog.length).toBe(1);
    expect(cal.energyLog[0]).toEqual({ y: 5, s: 1, w: "cold", p: 100, c: 40 });

    //the cap drops the oldest seasons: 20 years * 4 seasons
    cal.energyLog = [];
    for (let i = 0; i < 100; i++) {
        cal.year = i;
        cal.season = 0;
        cal.weather = null;
        cal.startEnergySample();
        cal.logEnergySample();
        cal.flushEnergySample();
    }
    expect(cal.energyLog.length).toBe(80);
    expect(cal.energyLog[0].y).toBe(20);

    //crossing a season boundary through tick() closes and reopens the sample
    cal.resetState();
    game.resPool.energyProd = 50;
    game.resPool.energyCons = 20;
    cal.day = cal.daysPerSeason - 0.01;
    cal.tick();
    expect(cal.energyLog.length).toBe(1);
    expect(cal.energyLog[0]).toEqual({ y: 0, s: 0, w: null, p: 50, c: 20 });
    expect(cal.season).toBe(1);
    expect(cal.energySample.s).toBe(1);
    expect(cal.energySample.n).toBe(0);
});

test("protectLeader pauses the game before catnip starvation can kill the village leader", () => {
    const village = game.village;
    const catnip = game.resPool.get("catnip");
    game.opts.protectLeader = true;
    catnip.value = 0;
    catnip.perTickCached = -1;

    village.sim.addKitten();
    const leader = village.sim.kittens[0];
    village.makeLeader(leader);
    const kittensBefore = village.sim.getKittens();

    village.update();
    expect(game.isPaused).toBe(true);
    expect(village.sim.getKittens()).toBe(kittensBefore);
    expect(village.leader).toBe(leader);

    //without a leader, the option does not pause and starvation proceeds normally
    game.isPaused = false;
    village.removeLeader();
    village.update();
    expect(game.isPaused).toBe(false);
    expect(village.sim.getKittens()).toBeLessThan(kittensBefore);
});

test("protectLeader sends max emergency shark caravans before pausing, even during catch-up", () => {
    const village = game.village;
    const dip = game.diplomacy;
    const catnip = game.resPool.get("catnip");
    const sharks = dip.get("sharks");
    const saved = {
        qol: game.opts.enableQoL,
        protectLeader: game.opts.protectLeader,
        emergency: dip.emergencyTrades.sharks
    };

    game.opts.enableQoL = true;
    game.opts.protectLeader = true;
    dip.emergencyTrades.sharks = true;
    sharks.unlocked = true;
    game.resPool.get("gold").value = 1000;
    game.resPool.get("manpower").maxValue = 1000;
    game.resPool.get("manpower").value = 1000;
    game.resPool.get("iron").value = 1000;
    catnip.unlocked = true;
    catnip.value = 0;
    catnip.perTickCached = -1;

    village.sim.addKitten();
    const leader = village.sim.kittens[0];
    village.makeLeader(leader);

    game.catchUpRemaining = 5;
    village.update();
    expect(game.isPaused).toBe(false);
    expect(village.sim.getKittens()).toBe(1);
    expect(village.leader).toBe(leader);
    expect(catnip.value).toBeGreaterThan(0);

    game.catchUpRemaining = 0;
    game.opts.enableQoL = saved.qol;
    game.opts.protectLeader = saved.protectLeader;
    dip.emergencyTrades.sharks = saved.emergency;
});

test("QoL auto explore restarts the last biome only with full hp and a third of catpower available", () => {
    const village = game.village;
    const map = village.map;
    const manpower = game.resPool.get("manpower");

    game.opts.enableQoL = true;
    village.autoExplore = true;
    map.lastBiome = "village"; //faunaPenalty 0, so nothing can knock the squad out
    map.hqLevel = 5;
    map.energy = 100;
    manpower.maxValue = 300;
    manpower.value = 1000;
    map.squad.hp = map.getMaxHP();

    village.update();
    expect(map.currentBiome).toBe("village");

    //an expedition already running is left alone, and a wounded squad waits
    map.currentBiome = null;
    map.squad.hp = map.getMaxHP() / 2;
    village.update();
    expect(map.currentBiome).toBe(null);

    map.squad.hp = map.getMaxHP();
    manpower.value = 99; // below a third of max catpower, even though a tick is affordable
    village.update();
    expect(map.currentBiome).toBe(null);

    manpower.value = manpower.maxValue / 3;
    village.update();
    expect(map.currentBiome).toBe("village");

    //the QoL master switch still gates it
    map.currentBiome = null;
    manpower.value = 1000;
    game.opts.enableQoL = false;
    village.update();
    expect(map.currentBiome).toBe(null);

    game.opts.enableQoL = true;
    village.autoExplore = false;
});

//--------------------------------
//      Spaceport test
//--------------------------------

test("Spaceports should be unlocked correctly and have a custom price logic applied", () => {
    game.science.get("advExogeology").researched = true;
    game.update();


    let controller = new classes.ui.btn.StagingBldBtnController(game);
    let model = controller.fetchModel({
        key: "warehouse",
        building: "warehouse"
    });
    controller.deltagrade(model, 1);
    expect(game.bld.get("warehouse").stage).toBe(1);
    expect(_get("warehouse").prices.find(price => price.name == "starchart").val).toBe(100000);


    //do not check prices
    game.devMode = true;
    _build("warehouse",10);
    expect(game.bld.get("warehouse").val).toBe(10);

    game.update();
    expect(Math.round(_get("warehouse").prices.find(price => price.name == "titanium").val)).toBe(40456);
    //starchart price should skyroket due to the custom price ratio
    expect(Math.round(_get("warehouse").prices.find(price => price.name == "starchart").val)).toBe(8134223);
});

//--------------------------------
//      buyItem internals
//--------------------------------
test("buyItem internals should work properly for Resource Retrieval", () => {
    const controller = new classes.ui.time.ChronoforgeBtnController(game);
    const model = controller.fetchModel({ id: "ressourceRetrieval" });

    

    //Before we get started, this test assumes certain things about Resource Retrievals:
    //We assume there is a limit of 100.
    //We assume the first one costs 1000 time crystals (TCs).
    //We assume the price ratio is 1.3.
    //Resource Retrievals should be representative of most buildings in the game, plus it has the unique limitBuild feature.

    //Try buying an item, but we have 0 TCs so it should fail:
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(model.metadata.on).toBe(0);
    expect(model.metadata.val).toBe(0);
    expect(itemBought).toBe(false);
    expect(reason).toBe("cannot-afford");

    //Enter dev mode:
    game.devMode = true;
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(model.metadata.on).toBe(1);
    expect(model.metadata.val).toBe(1);
    expect(itemBought).toBe(true);
    expect(reason).toBe("dev-mode");

    //Now exit dev mode & try to buy the next building legitimately.
    game.devMode = false;
    game.resPool.get("timeCrystal").value = 1350; //Enough for 1, with some spare change
    controller.updateEnabled(model); //After we gain the resources, there'd usually be a UI update that calls this
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(game.resPool.get("timeCrystal").value).toBe(50);
    expect(model.metadata.on).toBe(2);
    expect(model.metadata.val).toBe(2);
    expect(itemBought).toBe(true);
    expect(reason).toBe("paid-for");

    //Test that holding the CTRL key builds batchSize of the item.
    //Along the way, we'll test that the price updated properly.
    game.opts.batchSize = 6;
    game.resPool.get("timeCrystal").value = 100000; //Way more than needed
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, { ctrlKey: true, shiftKey: false });
    expect(game.resPool.get("timeCrystal").value).toBeCloseTo(78442.3093, 4);
    expect(model.metadata.on).toBe(8);
    expect(model.metadata.val).toBe(8);
    expect(itemBought).toBe(true);
    expect(reason).toBe("paid-for");

    //Test that holding the SHIFT key builds as many of the item as you can afford & overrides CTRL key.
    game.opts.noConfirm = true;
    game.resPool.get("timeCrystal").value = 1000000; //Enough to go from 8 to 21 buildings.
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, { ctrlKey: true, shiftKey: true });
    expect(model.metadata.on).toBe(21);
    expect(model.metadata.val).toBe(21);
    expect(game.resPool.get("timeCrystal").value).toBeCloseTo(203642.5938, 4);
    expect(itemBought).toBe(true);
    expect(reason).toBe("paid-for");

    //Test that we get the same result no matter the event parameters if we can't afford any.
    //We'll test each combination of 2 Boolean parameters for a total of 2^2 = 4 combinations
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, { ctrlKey: true, shiftKey: true });     //11
    expect(itemBought).toBe(false);
    expect(reason).toBe("cannot-afford");
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, { ctrlKey: false, shiftKey: true });    //01
    expect(itemBought).toBe(false);
    expect(reason).toBe("cannot-afford");
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, { ctrlKey: true, shiftKey: false });    //10
    expect(itemBought).toBe(false);
    expect(reason).toBe("cannot-afford");
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, { ctrlKey: false, shiftKey: false });   //00
    expect(itemBought).toBe(false);
    expect(reason).toBe("cannot-afford");

    //Double-check that nothing was built in any of those 4 tests:
    expect(model.metadata.on).toBe(21);
    expect(model.metadata.val).toBe(21);

    //Test that if we have unlimited resources, we only build up to the limit.
    game.resPool.get("timeCrystal").value = Infinity;
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, { ctrlKey: false, shiftKey: true });
    expect(model.metadata.on).toBe(100);
    expect(model.metadata.val).toBe(100);
    expect(itemBought).toBe(true);
    expect(reason).toBe("paid-for");

    //Test that we can't buy any more even if we have unlimited resources.
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(model.metadata.on).toBe(100);
    expect(model.metadata.val).toBe(100);
    expect(itemBought).toBe(false);
    expect(reason).toBe("already-bought");
});

test("buyItem internals should work properly for Calendar", () => {
    const controller = new com.nuclearunicorn.game.ui.TechButtonController(game);
    const model = controller.fetchModel({ id: "calendar" });

    //Before we get started, this test assumes certain things about Calendar:
    //We assume it costs 30 science.
    //Calendar should be representative of most techs & upgrades in the game.

    //Try buying an item, but we have 0 science so it should fail:
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(model.metadata.researched).toBe(false);
    expect(itemBought).toBe(false);
    expect(reason).toBe("cannot-afford");

    //Give ourselves plenty of science & try again; this time it should succeed:
    game.resPool.get("science").value = 100;
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(model.metadata.researched).toBe(true);
    expect(itemBought).toBe(true);
    expect(reason).toBe("paid-for");
    expect(game.resPool.get("science").value).toBe(70);

    //Try again; this time it should fail because already bought:
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(model.metadata.researched).toBe(true);
    expect(itemBought).toBe(false);
    expect(reason).toBe("already-bought");
    expect(game.resPool.get("science").value).toBe(70);
});

test("buyItem internals should work properly for Liberty & Tradition", () => {
    const controller = new classes.ui.PolicyBtnController(game);
    let model = controller.fetchModel({ id: "liberty" });

    //Before we get started, this test assumes certain things about Liberty:
    //We assume it costs 150 culture.
    //Liberty should be representative of most policies in the game.
    //Some policies have special conditions under which they're blocked; I won't test those here.

    game.opts.noConfirm = true;

    //Try buying an item, but we have 0 culture so it should fail:
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(model.metadata.researched).toBe(false);
    expect(itemBought).toBe(false);
    expect(reason).toBe("cannot-afford");

    //Give ourselves plenty of culture & try again; this time it should succeed:
    game.resPool.get("culture").value = 500;
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(model.metadata.researched).toBe(true);
    expect(itemBought).toBe(true);
    expect(reason).toBe("paid-for");
    expect(game.resPool.get("culture").value).toBe(350);

    //Try again; this time it should fail because already bought:
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(model.metadata.researched).toBe(true);
    expect(itemBought).toBe(false);
    expect(reason).toBe("already-bought");
    expect(game.resPool.get("culture").value).toBe(350);

    //Now test that Tradition is correctly blocked.
    model = controller.fetchModel({ id: "tradition" });
    expect(model.metadata.blocked).toBe(true);
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(model.metadata.researched).toBe(false);
    expect(itemBought).toBe(false);
    expect(reason).toBe("blocked");
    expect(game.resPool.get("culture").value).toBe(350);
});

test("buyItem internals should work properly for Fix Cryochamber", () => {
    const controller = new classes.ui.time.FixCryochamberBtnController(game);
    let model = controller.fetchModel({});

    const cryochambers = game.time.getVSU("cryochambers");
    const usedCryochambers = game.time.getVSU("usedCryochambers");

    //Fixing a Cryochamber should fail when we don't have any Used Cryochambers.
    controller.updateEnabled(model);
    controller.updateVisible(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(false);
    expect(reason).toBe("already-bought");
    expect(cryochambers.val).toBe(0);
    expect(usedCryochambers.val).toBe(0);

    usedCryochambers.val = 5;
    usedCryochambers.on = 5;

    //Fixing a Cryochamber should fail when it's not unlocked yet.
    controller.updateEnabled(model);
    controller.updateVisible(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(false);
    expect(reason).toBe("not-unlocked");
    expect(cryochambers.val).toBe(0);
    expect(usedCryochambers.val).toBe(5);

    game.workshop.get("chronoforge").researched = true;

    //Fixing a Cryochamber should fail when we can't afford it.
    controller.updateEnabled(model);
    controller.updateVisible(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(false);
    expect(reason).toBe("cannot-afford");
    expect(cryochambers.val).toBe(0);
    expect(usedCryochambers.val).toBe(5);

    for(const res of usedCryochambers.fixPrices) {
        game.resPool.addResEvent(res.name, res.val + 1 /*Give us a little extra to check the price is correct*/);
    }

    //Fixing a Cryochamber should succeed this time.
    controller.updateEnabled(model);
    controller.updateVisible(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(true);
    expect(reason).toBe("paid-for");
    expect(cryochambers.val).toBe(1);
    expect(usedCryochambers.val).toBe(4);

    //Now check that it should have cost us the correct amount of resources:
    for(const res of usedCryochambers.fixPrices) {
        expect(game.resPool.get(res.name).value).toBe(1);
    }
});

test("buyItem internals should work properly for crafting steel", () => {
    const controller = new com.nuclearunicorn.game.ui.CraftButtonController(game);
    const model = controller.fetchModel({ craft: "steel" });
    let wasItemBought = null;
    let callbackResult = null;
    const callbackFunction = function(success, extendedInfo) {
        wasItemBought = success;
        callbackResult = extendedInfo;
    };
    
    //Before we get started, this test assumes certain things about crafting steel:
    //We assume it costs 100 iron, 100 coal per craft.

    //We should start out with no resources:
    expect(game.resPool.get("steel").value).toBe(0);
    expect(game.resPool.get("iron").value).toBe(0);
    expect(game.resPool.get("coal").value).toBe(0);

    //Crafting should fail when we can't afford it:
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(false);
    expect(game.resPool.get("steel").value).toBe(0);
    expect(itemBought).toBe(false);
    expect(reason).toBe("cannot-afford");

    //Crafting should succeed when we can afford it:
    game.resPool.addResEvent("iron", 199);
    game.resPool.addResEvent("coal", 199);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(game.resPool.get("steel").value).toBe(1);
    expect(itemBought).toBe(true);
    expect(reason).toBe("paid-for");

    //Crafting should fail again because we consumed resources & don't have enough anymore:
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(game.resPool.get("steel").value).toBe(1);
    expect(game.resPool.get("iron").value).toBe(99);
    expect(game.resPool.get("coal").value).toBe(99);
    expect(itemBought).toBe(false);
    expect(reason).toBe("cannot-afford");
});

test("buyItem internals should work properly for shattering time crystals", () => {
    const controller = new classes.ui.time.ShatterTCBtnController(game);
    const model = controller.fetchModel({ prices: [{name: "timeCrystal", val: 1}] });
    

    //For shattering TCs, we'll watch what happens with the calendar year:
    expect(game.calendar.year).toBe(0);

    //Shattering should fail when we can't afford it:
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(game.calendar.year).toBe(0);
    expect(itemBought).toBe(false);
    expect(reason).toBe("cannot-afford");

    game.resPool.addResEvent("timeCrystal", 3);

    //Shattering should succeed when we can afford it:
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(game.calendar.year).toBe(1);
    expect(itemBought).toBe(true);
    expect(reason).toBe("paid-for");

    //Shattering should have cost us the correct amount of time crystals.
    expect(game.resPool.get("timeCrystal").value).toBe(2);
});

test("buyItem internals should work properly for items with no cost", () => {

    let handlerResult = null;
    const handlerFunction = function(model) { handlerResult = model.name; };
    let controller = new com.nuclearunicorn.game.ui.ButtonModernController(game);
    let model = controller.fetchModel({ name: "A", prices: [], handler: handlerFunction });

    //If we force-disable the model, we shouldn't be able to buy it:
    model.enabled = false;
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(false);
    expect(reason).toBe("not-enabled");
    expect(handlerResult).toBe(null); //Proof that the handler wasn't called

    //Buying a free item should be free & call the handler:
    model.enabled = true;
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(true);
    expect(reason).toBe("item-is-free");
    expect(handlerResult).toBe("A");

    controller = new classes.game.ui.GatherCatnipButtonController(game);
    model = controller.fetchModel({}); //We don't really need any properties in the model for this one

    //Gathering catnip should be free & always succeed:
    expect(game.resPool.get("catnip").value).toBe(0);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(true);
    expect(reason).toBe("item-is-free");
    expect(game.resPool.get("catnip").value).toBe(1);

    controller = new classes.ui.ChallengeBtnController(game);
    model = controller.fetchModel({ id: "pacifism" });

    //Toggle pending challenge should be free & always succeed:
    expect(model.metadata.pending).toBe(false);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(true);
    expect(reason).toBe("item-is-free");
    expect(model.metadata.pending).toBe(true);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(true);
    expect(reason).toBe("item-is-free");
    expect(model.metadata.pending).toBe(false);
});

test("buyItem internals should work properly for Renaissance", () => {
    let controller = new classes.ui.PrestigeBtnController(game);
    let model = controller.fetchModel({ id: "renaissance" });

    expect(game.prestige.getPerk("renaissance").researched).toBe(false);

    //Buying should FAIL if we don't have Metaphysics researched.
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(false);
    expect(reason).toBe("not-unlocked");
    expect(game.prestige.getPerk("renaissance").researched).toBe(false);

    game.science.get("metaphysics").researched = true;

    //Buying should still fail because we don't have paragon points...
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(false);
    expect(reason).toBe("cannot-afford");
    expect(game.prestige.getPerk("renaissance").researched).toBe(false);

    game.resPool.addResEvent("paragon", 100000);

    //Now, buying should succeed...
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(true);
    expect(reason).toBe("paid-for");
    expect(game.prestige.getPerk("renaissance").researched).toBe(true);

    //Buying should fail again, since it's a one-time purchase
    controller.updateEnabled(model);
    var {itemBought, reason} = controller.buyItem(model, null);
    expect(itemBought).toBe(false);
    expect(reason).toBe("already-bought");
});

test("Refine Catnip ×100 should fail if there isn't enough catnip", () => {
    let controller = new classes.game.ui.RefineCatnipButtonController(game);
    let model = controller.fetchModel({
        prices: [{ name: "catnip", val: 100 }]
    });

    //If we have 0 resources, nothing should happen!
    expect(game.resPool.get("catnip").value).toBe(0);
    expect(game.resPool.get("wood").value).toBe(0);
    controller.handleX100Click(model);
    expect(game.resPool.get("catnip").value).toBe(0);
    expect(game.resPool.get("wood").value).toBe(0);

    //If we have plenty of resources, it should work!
    game.resPool.addResEvent("catnip", 19999); //Enough for 1 craft, not enough for 2.
    expect(game.resPool.get("catnip").value).toBe(19999);
    expect(game.resPool.get("wood").value).toBe(0);
    controller.handleX100Click(model);
    expect(game.resPool.get("catnip").value).toBe(9999); //Should have consumed 10k catnip
    expect(game.resPool.get("wood").value).toBe(100); //No craft bonuses currently active

    //If we have some but not quite enough resources, nothing should happen!
    controller.handleX100Click(model);
    expect(game.resPool.get("catnip").value).toBe(9999);
    expect(game.resPool.get("wood").value).toBe(100);

    //Adding 1 catnip should make the craft work this time
    game.resPool.addResEvent("catnip", 1);
    expect(game.resPool.get("catnip").value).toBe(10000);
    expect(game.resPool.get("wood").value).toBe(100);
    controller.handleX100Click(model);
    expect(game.resPool.get("catnip").value).toBe(0); //Should have consumed 10k catnip
    expect(game.resPool.get("wood").value).toBe(200); //Crafted 100 more wood
});

test("Metaphysics upgrade unlock tree must be sensible", () => {
    //============
    //If an upgrade is unlocked by another upgrade, it should NOT be unlocked by default.
    //============
    var perksMap = {}; //Map.  Key is name of upgrade, value is whether it's unlocked by default.
    for (const perk of game.prestige.perks) {
        perksMap[perk.name] = Boolean(perk.defaultUnlocked);
    }
    //Now that we have a lookup table to know if an upgrade is unlocked by default, let's see which upgrades unlock each other:
    for (const perk of game.prestige.perks) {
        if (perk.unlocks && perk.unlocks.perks) {
            for (const unlock of perk.unlocks.perks) {
                //We are looping through which upgrades are unlocked by perk
                //If they're unlocked by something, then they should have a falsy defaultUnlocked!
                if (perksMap[unlock] !== false) {
                    //Seeing something like "Expected: false; Received: true" is unhelpful for the dev, so output a custom error message:
                    console.error(perk.name + " unlocks " + unlock + ", which is pointless since " + unlock + " is unlocked by default anyways.");
                }
                expect(perksMap[unlock]).toBe(false);
            }
        }
    }
});

test("Toggling hodl mode must liquidate b-coin at the pre-switch price", () => {
    const hodl = game.settings.getSetting("hodl");
    game.calendar.cryptoPrice = 1000; //legacy simulated price
    game.server.bcoinPrice = 63918;   //real-world price

    //Start out in legacy mode & buy a stash at the cheap simulated price
    game.settings.set(hodl, false);
    game.resPool.get("relic").value = 1e6;
    game.resPool.get("blackcoin").value = 0;
    game.diplomacy.buyBcoin();
    expect(game.resPool.get("blackcoin").value).toBe(1000);
    expect(game.resPool.get("relic").value).toBe(0);

    //Flipping to hodl cashes out at the old price, otherwise it'd be 1000 x 63918 relics for free
    game.settings.set(hodl, true);
    expect(game.opts.hodl).toBe(true);
    expect(game.resPool.get("blackcoin").value).toBe(0);
    expect(game.resPool.get("relic").value).toBe(1e6);

    //...and the same holds switching back, so neither direction is arbitrage
    game.diplomacy.buyBcoin();
    expect(game.resPool.get("blackcoin").value).toBe(1e6 / 63918);
    game.settings.set(hodl, false);
    expect(game.opts.hodl).toBe(false);
    expect(game.resPool.get("blackcoin").value).toBe(0);
    expect(game.resPool.get("relic").value).toBe(1e6);
});//--------------------------------
//      Map shipping guards (hunting branch)
//--------------------------------
test("Legacy map option ships disabled by default", () => {
    expect(game.opts.legacyMap).toBe(false);
});

test("Keep-one-kitten-per-job option ships disabled by default", () => {
    expect(game.opts.keepOneKittenPerJob).toBe(false);
});

test("Map is 100% authored: no TBD, every biome has effects, fauna and rewards", () => {
    const fs = require("fs");
    const village = fs.readFileSync("js/village.js", "utf8");
    const biomeRegion = village.slice(village.indexOf("maps: ["), village.indexOf("constructor: function"));
    expect(biomeRegion.includes("TBD")).toBe(false); // only the map data, not unrelated comments elsewhere

    for (const biome of game.village.map.biomes) {
        expect(biome.desc || biome.description).toBeTruthy();          // description shows in tooltip
        expect(biome.mobLevel).toBeGreaterThan(0);                     // fauna scales with tier
        expect(biome.rewards && biome.rewards.length).toBeGreaterThan(0); // every level grants something
        if (biome.name != "village" && biome.name != "cath") {
            expect(biome.effects && Object.keys(biome.effects).length).toBeGreaterThan(0); // production bonus
        }
    }
    const cath = game.village.getBiome("cath"), redmoon = game.village.getBiome("redmoon");
    expect(cath.faunaNames.length).toBeGreaterThan(0);
    expect(redmoon.faunaNames.length).toBeGreaterThan(0);
    expect(typeof redmoon.evaluateLocks).toBe("function");
});

test("Former dead-end biomes now have reachable unlock chains", () => {
    // scripted levels, then run the per-tick lock evaluation
    const levels = { plains: 15, forest: 15, hills: 10, desert: 10, rainForest: 10, volcano: 10, swamp: 10 };
    const saved = {};
    for (const name in levels) {
        const b = game.village.getBiome(name);
        saved[name] = { unlocked: b.unlocked, val: b.val, on: b.on };
        b.unlocked = true; b.val = levels[name];
    }
    const moon = game.space.getProgram("moonMission");
    const moonWasOn = moon.on;
    moon.on = true;
    game.village.map.updateLocks();
    for (const name of ["rainForest", "swamp", "bloodDesert", "redmoon", "desert", "mountain"]) {
        expect(game.village.getBiome(name).unlocked).toBe(true);
    }
    // restore whatever state we scripted
    for (const name in saved) {
        Object.assign(game.village.getBiome(name), saved[name]);
    }
    moon.on = moonWasOn;
});

test("All village.map i18n keys referenced in village.js exist in en.json", () => {
    const fs = require("fs");
    const village = fs.readFileSync("js/village.js", "utf8");
    const en = JSON.parse(fs.readFileSync("res/i18n/en.json", "utf8"));
    const used = village.match(/\$I\("(village\.map\.[a-zA-Z.]+)"/g) || [];
    expect(used.length).toBeGreaterThan(15);
    for (const raw of used) {
        const key = raw.slice(4, -1);
        expect(key in en).toBe(true); // en.json is flat, toHaveProperty would walk nested paths
    }
});

test("Explorers return home when energy runs out", () => {
    const map = game.village.map;
    map.currentBiome = "plains";
    map.energy = 0.05;
    map.explore("plains");
    expect(map.energy).toBe(0);
    expect(map.currentBiome).toBe(null);
});

test("Squad hp regen scales with max HP (baseline 0.1 with no leader)", () => {
    const map = game.village.map;
    map.squad.hp = 10;
    map.energy = 100;
    game.village.update();
    expect(map.getMaxHP()).toBe(20);
    expect(map.squad.hp).toBeCloseTo(10.1, 6); // single regen application per tick (duplicate idle regen removed)
});
test("Fauna cannot spawn in a biome with faunaPenalty 0 (home biome)", () => {
    const homeBiome = game.village.getBiome("village");
    expect(homeBiome.faunaPenalty).toBe(0);
    for (var i = 0; i < 20; i++) { game.village.update(); }
    expect(homeBiome.fauna && homeBiome.fauna.length).toBeFalsy();
});

test("Dead fauna stuck on an idle biome is reaped", () => {
    const homeBiome = game.village.getBiome("village");
    homeBiome.fauna = [{ title: "ghost", hp: 0 }];
    game.village.update();
    expect(homeBiome.fauna.length).toBe(0);
});

test("Fauna spawning on a never-leveled biome is not NaN", () => {
    const plains = game.village.getBiome("plains");
    delete plains.on; // never explored / not in the save
    delete plains.fauna; // as after a fresh load
    const fauna = game.village.map.createFauna(plains, "raptor");
    expect(fauna.hp).toBeGreaterThan(0);
    expect(fauna.level).toBeGreaterThan(0);
});

test("Designed biome bonuses reach the engine effects cache", () => {
    const map = game.village.map;
    const hills = game.village.getBiome("hills");
    hills.unlocked = true; hills.val = 5; hills.on = 3;
    map.updateEffectCached();
    expect(game.globalEffectsCached["ironRatio"]).toBeCloseTo(0.03, 8);
    hills.on = 0; map.updateEffectCached(); // restore
});

test("HQ upgrade model carries a visible manpower price", () => {
    const controller = new classes.village.ui.map.UpgradeHQController(game);
    const model = controller.fetchModel({ key: "upgradeHQ", name: "Upgrade HQ", prices: [{ name: "manpower", val: 250 }] });
    controller.fetchExtendedModel(model);
    expect(model.priceModels.length).toBe(1);
    expect(model.priceModels[0].title).toContain("manpower"); // i18n stub resolves to $resources.manpower.title$ in test env
    expect(model.priceModels[0].val).toBe(250);
    game.village.map.hqLevel = 1;
    const secondLvl = controller.getPrices(model);
    expect(secondLvl[0].val).toBeCloseTo(312.5, 5);
});

test("catch-up replays ticks missed while the tab was hidden", () => {
    game.lastTickWallTime = Date.now() - 10 * 1000; //10s hidden = 50 ticks @ 5 tps
    const start = game.ticks;
    game.catchUpSinceLastTick();
    const replayed = game.ticks - start;
    expect(replayed).toBeGreaterThanOrEqual(45);
    expect(replayed).toBeLessThanOrEqual(55);

    //the replayed period is consumed: an immediate second call must not re-replay it
    const after = game.ticks;
    game.catchUpSinceLastTick();
    expect(game.ticks).toBe(after);
});

test("catch-up is capped at 24h of game time and replayed in slices", () => {
    game.lastTickWallTime = Date.now() - 25 * 60 * 60 * 1000; //25h away
    const cap = 24 * 60 * 60 * game.ticksPerSecond; //432000 ticks
    const start = game.ticks;
    game.catchUpSinceLastTick();
    //first slice runs synchronously (<=500 ticks), the rest is scheduled
    expect(game.ticks - start).toBeLessThanOrEqual(500);
    expect(game.catchUpRemaining).toBeGreaterThan(0);
    expect(game.catchUpRemaining + (game.ticks - start)).toBe(cap);
    game.catchUpRemaining = 0; //cancel the scheduled slices
});

test("throttled ticks while the tab is hidden are banked and replayed", () => {
    let hidden = true;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });

    game.tickDeficitMs = 0;
    game.lastTickWallTime = Date.now() - 1000; //1s between ticks while hidden, expected 200ms
    game.tick();
    expect(game.tickDeficitMs).toBeGreaterThanOrEqual(700); //~800ms of lateness banked

    hidden = false;
    game.lastTickWallTime = Date.now(); //just ticked, no extra elapsed time
    const start = game.ticks;
    game.catchUpSinceLastTick();
    expect(game.ticks - start).toBeGreaterThanOrEqual(3); //deficit alone replays ~4 ticks
    expect(game.tickDeficitMs).toBe(0);
});

test("simple resources building filter keeps only non-crafted prices", () => {
    const meta = name => game.bld.getBuildingExt(name).getMeta();
    expect(game.bld.isSimplePriceBuilding(meta("hut"))).toBe(true); //wood
    expect(game.bld.isSimplePriceBuilding(meta("field"))).toBe(true); //catnip
    expect(game.bld.isSimplePriceBuilding(meta("warehouse"))).toBe(false); //beam + slab
    expect(game.bld.isSimplePriceBuilding(meta("factory"))).toBe(false); //crafted + titanium
    const groups = game.bld.getBuildingGroups(true).map(g => g.name);
    expect(groups).toContain("simple");
});

test("unaffordable-but-storable buttons get the shortage state", () => {
    const controller = new classes.ui.time.ChronoforgeBtnController(game);
    game.opts.highlightUnavailable = true;

    const model = controller.fetchModel({ id: "ressourceRetrieval" }); //1000 TCs, no storage cap
    controller.updateEnabled(model);
    expect(model.enabled).toBe(false);
    expect(model.shortage).toBe(true); //storage has room → red title

    game.resPool.get("timeCrystal").maxValue = 500; //price can never fit
    controller.updateEnabled(model);
    expect(model.enabled).toBe(false);
    expect(model.shortage).toBe(false); //storage-capped → plain grey
});
