/* ==================================================================
   TOURNAMENT SETTINGS
   ------------------------------------------------------------------
   Edit this file to update the website. Every date, number, prize
   and FAQ answer on the page is read from here. There is no backend
   and no build step: save the file and refresh the browser.

   NOTE: the values below are PLACEHOLDERS. Replace them with the
   real tournament details before publishing.
   ================================================================== */

window.TOURNAMENT = {
  // ---- Name ------------------------------------------------------
  name: "New Year Poker Championship",
  edition: "2027",
  tagline: "Start the new year at the felt. One night, one table, one champion.",

  // ---- When & where ---------------------------------------------
  // Start time at the venue, with the venue's UTC offset (+04:00).
  // While it is null the site shows "Date to be announced" and hides
  // the countdown. When the date is set, write it like this:
  //   start: "2027-01-10T18:00:00+04:00",
  // and the countdown and "Add to calendar" button appear automatically.
  start: null,
  dateNote: "Coming in 2027",       // shown while there is no exact date
  doorsOpen: "17:00",               // only shown once the date is set
  estimatedHours: 5,                // length of the calendar event
  venue: "Venue to be announced",
  address: "",                      // e.g. "12 Main Street, City"

  // ---- Format ----------------------------------------------------
  game: "No-Limit Texas Hold'em",
  currency: "GEL",
  currencyAfter: true,              // true: "30 GEL"   false: "$30"
  buyIn: 30,
  maxPlayers: 10,
  // Prize pool = buy-in x players (10 x 30 = 300 GEL).
  // Set a number here instead of null to use a fixed prize pool.
  prizePool: null,
  startingStack: 20000,
  levelMinutes: 20,
  lateRegLevel: 6,                  // late registration closes after this level
  reEntry: "One re-entry allowed until late registration closes",
  minAge: 18,

  // Shown in the Details section and the FAQ.
  registrationNote:
    "Registration details will be announced soon. Check back on this page for updates.",

  // ---- Blind structure ------------------------------------------
  // [small blind, big blind, big blind ante]  or  { break: minutes }
  blinds: [
    [100, 200, 200],
    [200, 300, 300],
    [200, 400, 400],
    [300, 600, 600],
    [400, 800, 800],
    [500, 1000, 1000],
    { break: 15 },
    [600, 1200, 1200],
    [800, 1600, 1600],
    [1000, 2000, 2000],
    [1200, 2400, 2400],
    [1500, 3000, 3000],
    [2000, 4000, 4000],
    { break: 15 },
    [2500, 5000, 5000],
    [3000, 6000, 6000],
    [4000, 8000, 8000],
    [5000, 10000, 10000],
    [6000, 12000, 12000],
    [8000, 16000, 16000],
    [10000, 20000, 20000],
    [15000, 30000, 30000],
  ],

  // ---- Prizes ----------------------------------------------------
  // Percent of the prize pool for 1st, 2nd, 3rd ... (should add up to 100)
  // 70 / 30 of 300 GEL = 210 GEL and 90 GEL.
  payouts: [70, 30],

  // ---- FAQ -------------------------------------------------------
  // You can use {buyIn}, {startingStack}, {levelMinutes}, {minAge},
  // {reEntry}, {registrationNote}, {game}, {doorsOpen}, {estimatedHours}
  faq: [
    {
      q: "I've never played poker. Can I still take part?",
      a: "Absolutely. Head to the Learn to play section above: it walks you through a full hand of {game} step by step and explains how a tournament works.",
    },
    {
      q: "How do I register?",
      a: "{registrationNote}",
    },
    {
      q: "What do I get for the buy-in?",
      a: "Your seat in the tournament and {startingStack} tournament chips. Chips have no cash value; prizes are paid by finishing position.",
    },
    {
      q: "What happens if I lose all my chips?",
      a: "You're eliminated from the tournament. {reEntry}.",
    },
    {
      q: "How long will it last?",
      a: "Blind levels are {levelMinutes} minutes long. Plan for the whole evening: a single table usually needs around {estimatedHours} hours to crown a champion.",
    },
    {
      q: "Is there an age limit?",
      a: "Yes. All players must be {minAge} or older and bring a valid photo ID.",
    },
    {
      q: "What time should I arrive?",
      a: "The start time will be announced together with the date. Arrive a little early to find your seat and get settled before the first hand is dealt.",
    },
  ],
};
