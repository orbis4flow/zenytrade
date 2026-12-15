/* ==========================================================================
   ZenyTrade, mock data set. Swap for API responses when the backend lands.
   Asset marks: country flags from flagcdn.com, coin marks from Simple Icons.
   ========================================================================== */
(function (global) {
  'use strict';

  function flag(code) { return 'https://flagcdn.com/w40/' + code + '.png'; }
  function coin(slug, hex) { return 'https://cdn.simpleicons.org/' + slug + '/' + hex; }

  /* icon spec per market:
       {pair:['eu','us']}  two flags, overlapped
       {flag:'us'}         single flag
       {img:'<url>'}       coin / brand mark
       {lucide:'waves'}    generic glyph
       {text:'Au'}         two-letter fallback                                */
  var markets = [
    { sym:'EUR/USD', name:'Euro / US Dollar',  cat:'forex',       icon:{pair:['eu','us']}, price:'1.08650', chg: 0.18, payout:88, vol:0.0016, base:1.0865, dp:5 },
    { sym:'GBP/USD', name:'Pound / US Dollar', cat:'forex',       icon:{pair:['gb','us']}, price:'1.29900', chg:-0.24, payout:87, vol:0.0019, base:1.299, dp:5 },
    { sym:'USD/JPY', name:'US Dollar / Yen',   cat:'forex',       icon:{pair:['us','jp']}, price:'160.450', chg: 0.31, payout:86, vol:0.19,   base:160.45, dp:3 },
    { sym:'AUD/USD', name:'Aussie / US Dollar',cat:'forex',       icon:{pair:['au','us']}, price:'0.65700', chg:-0.09, payout:86, vol:0.0014, base:0.657, dp:5 },
    { sym:'USD/CHF', name:'US Dollar / Franc', cat:'forex',       icon:{pair:['us','ch']}, price:'0.85350', chg:-0.14, payout:86, vol:0.0011, base:0.8535, dp:5 },
    { sym:'USD/CAD', name:'US Dollar / Loonie',cat:'forex',       icon:{pair:['us','ca']}, price:'1.42400', chg: 0.11, payout:86, vol:0.0016, base:1.424, dp:5 },
    { sym:'NZD/USD', name:'Kiwi / US Dollar',  cat:'forex',       icon:{pair:['nz','us']}, price:'0.53980', chg:-0.21, payout:85, vol:0.0011, base:0.5398, dp:5 },
    { sym:'EUR/GBP', name:'Euro / Pound',      cat:'forex',       icon:{pair:['eu','gb']}, price:'0.83640', chg: 0.07, payout:85, vol:0.00088, base:0.8364, dp:5 },
    { sym:'EUR/JPY', name:'Euro / Yen',        cat:'forex',       icon:{pair:['eu','jp']}, price:'174.330', chg: 0.42, payout:85, vol:0.22,   base:174.33, dp:3 },
    { sym:'GBP/JPY', name:'Pound / Yen',       cat:'forex',       icon:{pair:['gb','jp']}, price:'208.420', chg: 0.58, payout:84, vol:0.3,   base:208.42, dp:3 },
    { sym:'AUD/JPY', name:'Aussie / Yen',      cat:'forex',       icon:{pair:['au','jp']}, price:'105.420', chg:-0.17, payout:84, vol:0.17,   base:105.42, dp:3 },
    { sym:'EUR/CHF', name:'Euro / Franc',      cat:'forex',       icon:{pair:['eu','ch']}, price:'0.92730', chg: 0.05, payout:84, vol:0.00076, base:0.9273, dp:5 },
    { sym:'USD/ZAR', name:'US Dollar / Rand',  cat:'forex',       icon:{pair:['us','za']}, price:'17.4000', chg: 0.64, payout:80, vol:0.057,   base:17.4, dp:4 },
    { sym:'USD/KES', name:'US Dollar / Shilling', cat:'forex',    icon:{pair:['us','ke']}, price:'130.010', chg:-0.08, payout:79, vol:0.24,   base:130.01, dp:3 },
    { sym:'USD/MXN', name:'US Dollar / Peso',  cat:'forex',       icon:{pair:['us','mx']}, price:'19.8000', chg: 0.29, payout:80, vol:0.059,   base:19.8, dp:4 },
    { sym:'BTC/USD', name:'Bitcoin',           cat:'crypto',      icon:{img:coin('bitcoin','F7931A')},  price:'47,240.00', chg: 1.92, payout:84, vol:84, base:47240, dp:2 },
    { sym:'ETH/USD', name:'Ethereum',          cat:'crypto',      icon:{img:coin('ethereum','627EEA')}, price:'1,445.20',  chg:-1.07, payout:83, vol:3.8,   base:1445.2, dp:2 },
    { sym:'SOL/USD', name:'Solana',            cat:'crypto',      icon:{img:coin('solana','9945FF')},   price:'59.91',     chg: 2.64, payout:82, vol:0.5, base:59.91, dp:2 },
    { sym:'XRP/USD', name:'XRP',               cat:'crypto',      icon:{img:coin('xrp','23292F')},      price:'0.7932',    chg: 1.34, payout:80, vol:0.018, base:0.7932, dp:4 },
    { sym:'BNB/USD', name:'BNB',               cat:'crypto',      icon:{img:coin('binance','F3BA2F')},  price:'451.40',    chg: 0.86, payout:81, vol:5.3,   base:451.4, dp:2 },
    { sym:'ADA/USD', name:'Cardano',           cat:'crypto',      icon:{img:coin('cardano','0033AD')},  price:'0.1302',    chg:-1.42, payout:79, vol:0.0031, base:0.1302, dp:4 },
    { sym:'DOGE/USD',name:'Dogecoin',          cat:'crypto',      icon:{img:coin('dogecoin','C2A633')}, price:'0.04924',   chg: 3.18, payout:78, vol:0.0019, base:0.04924, dp:5 },
    { sym:'LTC/USD', name:'Litecoin',          cat:'crypto',      icon:{img:coin('litecoin','345D9D')}, price:'35.950',    chg:-0.74, payout:80, vol:0.51, base:35.95, dp:3 },
    { sym:'DOT/USD', name:'Polkadot',          cat:'crypto',      icon:{img:coin('polkadot','E6007A')}, price:'0.5412',    chg: 1.05, payout:79, vol:0.011, base:0.5412, dp:4 },
    { sym:'LINK/USD',name:'Chainlink',         cat:'crypto',      icon:{img:coin('chainlink','375BD2')},price:'7.444',     chg: 2.07, payout:80, vol:0.14, base:7.444, dp:3 },
    { sym:'POL/USD', name:'Polygon',           cat:'crypto',      icon:{img:coin('polygon','7B3FE4')},  price:'0.06134',   chg:-0.88, payout:78, vol:0.0013, base:0.06134, dp:5 },
    { sym:'XLM/USD', name:'Stellar',           cat:'crypto',      icon:{img:coin('stellar','7D00FF')},  price:'0.12370',   chg: 0.92, payout:77, vol:0.0044, base:0.1237, dp:5 },
    { sym:'XMR/USD', name:'Monero',            cat:'crypto',      icon:{img:coin('monero','FF6600')},   price:'335.20',    chg:-1.18, payout:78, vol:4.3, base:335.2, dp:2 },
    { sym:'XAU/USD', name:'Gold spot',         cat:'commodities', icon:{text:'Au'},        price:'3,781.30', chg: 0.05, payout:85, vol:5.5,  base:3781.3, dp:2 },
    { sym:'XAG/USD', name:'Silver spot',       cat:'commodities', icon:{text:'Ag'},        price:'45.310',   chg:-0.62, payout:82, vol:0.099, base:45.31, dp:3 },
    { sym:'WTI',     name:'Crude oil WTI',     cat:'commodities', icon:{lucide:'fuel'},    price:'81.210',   chg: 0.88, payout:81, vol:0.12, base:81.21,  dp:3 },
    { sym:'US 500',  name:'S&P 500 index',     cat:'indices',     icon:{flag:'us'},        price:'7,222.50', chg: 0.35, payout:86, vol:7.1,  base:7222.5, dp:2 },
    { sym:'US 100',  name:'Nasdaq 100 index',  cat:'indices',     icon:{flag:'us'},        price:'26,454.20',chg: 0.74, payout:85, vol:31,   base:26454.2,  dp:2 },
    { sym:'UK 100',  name:'FTSE 100 index',    cat:'indices',     icon:{flag:'gb'},        price:'10,976.90', chg:-0.12, payout:84, vol:9.4,    base:10976.9, dp:2 },
    { sym:'GER 40',  name:'DAX 40 index',      cat:'indices',     icon:{flag:'de'},        price:'25,799.40',chg: 0.28, payout:84, vol:27,   base:25799.4,  dp:2 },
    { sym:'Volatility 75', name:'Synthetic index', cat:'synthetics', icon:{lucide:'waves'},    price:'412,880.4', chg: 2.41, payout:92, vol:420, base:412880, dp:1 },
    { sym:'Volatility 25', name:'Synthetic index', cat:'synthetics', icon:{lucide:'waves'},    price:'2,684.31',  chg:-0.53, payout:90, vol:3.1, base:2684.3, dp:2 },
    { sym:'Boom 500',      name:'Synthetic index', cat:'synthetics', icon:{lucide:'activity'}, price:'9,142.77',  chg: 0.19, payout:89, vol:8,   base:9142.8, dp:2 }
  ];

  var CATS = {
    forex:'Forex', crypto:'Crypto', commodities:'Commodities',
    indices:'Indices', synthetics:'Synthetics'
  };

  function assetHTML(m) {
    var i = m.icon || {};
    if (i.pair) {
      return '<span class="asset asset-pair">' +
             '<img src="' + flag(i.pair[0]) + '" alt="" loading="lazy">' +
             '<img src="' + flag(i.pair[1]) + '" alt="" loading="lazy">' +
             '</span>';
    }
    if (i.flag) return '<span class="asset"><img src="' + flag(i.flag) + '" alt="" loading="lazy"></span>';
    if (i.img)  return '<span class="asset asset-coin"><img src="' + i.img +
                       '" alt="" width="18" height="18" style="width:18px;height:18px;object-fit:contain" loading="lazy"></span>';
    if (i.lucide) return '<span class="asset"><i data-lucide="' + i.lucide + '" class="i-sm"></i></span>';
    return '<span class="asset">' + (i.text || m.sym.slice(0, 2)) + '</span>';
  }

  function rowHTML(m, idx) {
    var up = m.chg >= 0;
    return '<a class="mkt-row" href="/trade?symbol=' + encodeURIComponent(m.sym) + '">' +
      assetHTML(m) +
      '<span class="mkt-name"><b>' + m.sym + '</b><span>' + m.name + '</span></span>' +
      '<canvas class="spark" data-seed="' + (idx * 13 + 5) + '" data-up="' + up + '" ' +
        'width="78" height="28"></canvas>' +
      '<span class="mkt-val">' +
        '<b class="mono">' + m.price + '</b>' +
        '<span class="' + (up ? 'up' : 'down') + '">' + (up ? '+' : '') + m.chg.toFixed(2) + '%</span>' +
      '</span>' +
      '<span class="tag mkt-payout">' + m.payout + '%</span>' +
      '<i data-lucide="chevron-right" class="i-sm dim"></i>' +
    '</a>';
  }

  function drawSparklines() {
    document.querySelectorAll('canvas.spark').forEach(function (c) {
      OrbisChart.sparkline(c, Number(c.dataset.seed), c.dataset.up === 'true');
    });
  }

  /* ------------------------------------------------------------ trades -- */
  var openTrades = [
    { id:'OB-948213', sym:'EUR/USD', dir:'Rise', stake:3250, entry:'1.08622', now:'1.08651', ends:'00:41', pl:+2860 },
    { id:'OB-948198', sym:'BTC/USD', dir:'Fall', stake:6500, entry:'47,301.0', now:'47,240.0', ends:'02:08', pl:+5460 },
    { id:'OB-948155', sym:'Volatility 75', dir:'Rise', stake:1300, entry:'412,410', now:'412,880', ends:'00:12', pl:+1196 },
    { id:'OB-948101', sym:'XAU/USD', dir:'Rise', stake:1950, entry:'3,782.00', now:'3,781.30', ends:'04:55', pl:-1950 }
  ];


  global.OrbisData = {
    markets: markets,
    cats: CATS,
    assetHTML: assetHTML,
    rowHTML: rowHTML,
    drawSparklines: drawSparklines,
    bySymbol: function (s) {
      for (var i = 0; i < markets.length; i++) if (markets[i].sym === s) return markets[i];
      return null;
    },
    openTrades: openTrades,
    /* shillings: the API layer (api.js) converts everything before it gets here */
    money: function (n) {
      n = Number(n) || 0;
      var a = Math.abs(n), dp = a >= 100 ? 0 : 2;
      return (n < 0 ? '-' : '') + 'KSh ' + a.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
    }
  };
})(window);
