/* ==========================================================================
   ZenyTrade, placing and settling contracts
   One place the Trade page goes through for money. With the API connected
   the backend holds the balance: placing takes the stake, settling pays back
   what the contract returned, selling back pays 75% of the stake. Offline,
   the same rules run against the balance in the account card, so a demo
   balance moves either way.

   The Demo account runs entirely in the browser, on the same rules as the
   Venti terminal: the result is the market's, not a coin flip. Rise wins if
   the price at expiry is above the entry, Fall if it is below. An unchanged
   price is a tie and the stake comes back in full. A win returns the stake
   plus the profit, the profit rounded down to the cent. With no price to read
   at expiry the contract is void and refunded. Demo never touches the server.
   ========================================================================== */
(function (global) {
  'use strict';

  var API = global.OrbisAPI;
  var SELL_BACK = 0.75;

  function live() { return !!(API && API.connected && API.signedIn()); }
  var DEMO_START = 100000;
  /* demo is the browser's own; only real money goes to the server */
  function remote(kind) { return live() && kind !== 'demo'; }
  function account() { return global.orbisActiveAccount ? global.orbisActiveAccount() : 'demo'; }
  function balance(kind) { return global.orbisBalance ? global.orbisBalance(kind) : 0; }
  function setBalance(kind, v) { if (global.orbisSetBalance) global.orbisSetBalance(kind, v); }
  function round2(n) { return Math.round(n * 100) / 100; }
  function num(text) { return Number(String(text).replace(/,/g, '')); }

  /* the price the chart is showing right now */
  function price() {
    var el = document.getElementById('price');
    return el ? el.textContent.trim() : '';
  }

  /* 'won' | 'lost' | 'tie' */
  function outcome(dir, entry, exit) {
    var a = num(entry), b = num(exit);
    if (b === a) return 'tie';
    return (dir === 'Rise') === (b > a) ? 'won' : 'lost';
  }
  function floor2(n) { return Math.floor(n * 100 + 1e-9) / 100; }

  /* ------------------------------------------------------------ place --- */
  /* c: { sym, dir, stake, payout, seconds, entry }. Resolves to the trade,
     with the balance after the stake has gone. */
  function place(c) {
    var kind = account();
    if (remote(kind)) {
      return API.post('/trades', {
        account: kind, symbol: c.sym, direction: c.dir, stake: c.stake,
        payout_pct: c.payout, duration_s: c.seconds, entry_price: String(c.entry)
      }).then(function (t) {
        setBalance(kind, t.balance);
        return t;
      });
    }
    var bal = balance(kind);
    if (c.stake > bal) return Promise.reject(new Error('Not enough balance for that stake.'));
    setBalance(kind, round2(bal - c.stake));
    return Promise.resolve({
      id: 'OB-' + Math.random().toString(36).slice(2, 9).toUpperCase(), local: true, account: kind,
      sym: c.sym, dir: c.dir, stake: c.stake, payout: c.payout, entry: String(c.entry), status: 'open',
      balance: round2(bal - c.stake)
    });
  }

  /* ----------------------------------------------------------- settle --- */
  /* Resolves to { won, returned, profit, entry, exit, balance }. */
  function settle(t, exit) {
    exit = exit || price();
    if (!t.local) {
      return API.post('/trades/' + encodeURIComponent(t.id) + '/settle', { exit_price: String(exit) })
        .then(function (r) {
          setBalance(t.account, r.balance);
          return { won: r.status === 'won', void: r.status === 'void', returned: r.returned, profit: r.profit,
                   entry: r.entry, exit: r.exit, balance: r.balance };
        });
    }
    /* no readable price at expiry: void, stake back */
    var res = (exit === '' || isNaN(num(exit))) ? 'void' : outcome(t.dir, t.entry, exit);
    var returned = res === 'won' ? round2(t.stake + floor2(t.stake * t.payout / 100))
                 : res === 'lost' ? 0 : t.stake;
    var bal = round2(balance(t.account) + returned);
    setBalance(t.account, bal);
    return Promise.resolve({ won: res === 'won', tie: res === 'tie', void: res === 'void' || res === 'tie', returned: returned,
                             profit: round2(returned - t.stake), entry: t.entry, exit: String(exit), balance: bal });
  }

  /* ------------------------------------------------------------- sell --- */
  function sell(t) {
    if (!t.local) {
      return API.post('/trades/' + encodeURIComponent(t.id) + '/sell').then(function (r) {
        setBalance(t.account, r.balance);
        return { returned: r.returned, balance: r.balance };
      });
    }
    var returned = round2(t.stake * SELL_BACK);
    var bal = round2(balance(t.account) + returned);
    setBalance(t.account, bal);
    return Promise.resolve({ returned: returned, balance: bal });
  }

  /* ------------------------------------------------------- demo reset --- */
  function resetDemo() {
    setBalance('demo', DEMO_START);
    return Promise.resolve({ kind: 'demo', balance: DEMO_START });
  }

  /* real money is only staked at a price the server's feed holds right now;
     the Trade page says whether the market on screen has one */
  function canTrade(kind) {
    if ((kind || account()) !== 'real' || !live()) return true;
    return !!(global.orbisLiveMarket && global.orbisLiveMarket());
  }

  global.OrbisTrading = { place: place, settle: settle, sell: sell, resetDemo: resetDemo,
                          canTrade: canTrade, price: price, live: live };
})(window);
