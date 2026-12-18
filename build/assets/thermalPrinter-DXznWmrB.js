async function at(o,r,R,I,M,P,E,h,F,a){let l="";const m=t=>t?new Date(t).toLocaleDateString("en-GB"):"-",S=t=>{var v,u,d,b;return t.type==="payment"?t.paymentType==="incoming"?Math.trunc(t.amount||0):0:t.type==="Purchase"?t.amount?Math.trunc(t.amount):((v=t.saudaCuts)==null?void 0:v.reduce((i,n)=>i+Math.trunc(n.cutFine*n.rate/1e3),0))||0:t.type==="Gold Purchase"?Math.trunc(t.totalAmount||t.amount||((u=t.saudaCuts)==null?void 0:u.reduce((i,n)=>i+Math.trunc(n.cutFine*n.rate/(n.ratePer||10)),0))||0):t.type==="crosscut"?t.creditDebitType==="debit"?Math.abs(Math.trunc(t.totalProfitLoss||0)):0:t.type==="sales-return"?((d=t.saudaCuts)==null?void 0:d.reduce((i,n)=>i+Math.trunc(n.cutFine*n.rate/1e3),0))||0:t.type==="Gold Sales Return"?Math.trunc(t.totalAmount||t.amount||((b=t.saudaCuts)==null?void 0:b.reduce((i,n)=>i+Math.trunc(n.cutFine*n.rate/(n.ratePer||10)),0))||0):t.type==="debit-note"?Math.trunc(t.amount||0):0},p=t=>{var v,u,d,b;return t.type==="payment"?t.paymentType==="outgoing"?Math.trunc(t.amount||0):0:t.type==="sales"?((v=t.saudaCuts)==null?void 0:v.reduce((i,n)=>i+Math.trunc(n.cutFine*n.rate/1e3),0))||0:t.type==="Gold Sales"?Math.trunc(t.totalAmount||t.amount||((u=t.saudaCuts)==null?void 0:u.reduce((i,n)=>i+Math.trunc(n.cutFine*n.rate/(n.ratePer||10)),0))||0):t.type==="crosscut"?t.creditDebitType==="credit"?Math.abs(Math.trunc(t.totalProfitLoss||0)):0:t.type==="sales-return"||t.type==="Gold Sales Return"?0:t.type==="Purchase Return"?t.amount?Math.trunc(t.amount):((d=t.saudaCuts)==null?void 0:d.reduce((i,n)=>i+Math.trunc(n.cutFine*n.rate/1e3),0))||0:t.type==="Gold Purchase Return"?Math.trunc(t.totalAmount||t.amount||((b=t.saudaCuts)==null?void 0:b.reduce((i,n)=>i+Math.trunc(n.cutFine*n.rate/(n.ratePer||10)),0))||0):t.type==="credit-note"?Math.trunc(t.amount||0):0};console.log(R);let f=0,$=0;const y=Math.abs(Math.trunc((o==null?void 0:o.openingBalance)||0)),D=(o==null?void 0:o.openingBalanceType)==="dena",N=y>0&&D?y:0,s=y>0&&!D?y:0;let L=N-s;l+=`
    <html>
    <head>
      <title>Party Ledger</title>
      <style>
        @page {
          size: A4;
          margin: 12mm 5mm 12mm 5mm;
          @top-center { content: "${o.partyName||"-"}"; font-size: 11px; border-bottom: 1px solid #333; padding-bottom: 2px; }
          @bottom-center { content: "Page " counter(page); font-size: 9.5px; }
        }
        body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 11px; padding: 0; line-height: 1.25; }
        .ledger-header { text-align: center; margin-bottom: 8px; border-bottom: 1px solid #000; padding-bottom: 5px; }
        .ledger-header h2 { margin: 0; font-size: 16px; font-weight: bold; }
        .ledger-header .sub { margin: 3px 0 0; font-size: 11px; color: #333; }
        .ledger-table { width: 100%; border-collapse: collapse; margin-top: 5px; }
        .ledger-table th, .ledger-table td { border: 1px dotted #ccc; padding: 3px 5px; text-align: left; vertical-align: top; }
        .ledger-table th { font-weight: bold; background: none; font-size: 11px; }
        .ledger-table td { font-size: 10.5px; }
        .ledger-table .num { text-align: right; }
        .ledger-table .center { text-align: center; }
        .ledger-table .bold { font-weight: bold; }
        .ledger-table tbody tr:nth-child(even) { background: #f9f9f9; }
        .totals-row td { border-top: 2px solid #333; font-weight: bold; font-size: 11px; }
        .opening-row td { border-top: 2px solid #333; background: #f5f5f5; font-weight: bold; font-size: 11px; }
        .closing { margin-top: 8px; border-top: 1px solid #333; padding-top: 5px; }
        .closing table { width: 100%; border-collapse: collapse; }
        .closing td { border: none; padding: 2px 0; font-size: 11px; }
        .closing .num { text-align: right; }
      </style>
    </head>
    <body>
      <div class="ledger-header">
        <h2>${o.partyName||"-"}</h2>
        <div class="sub">${M&&P?m(M)+" to "+m(P):"Ledger Statement"}</div>
      </div>

      <table class="ledger-table">
        <thead>
          <tr>
            <th style="width:40px;">Date</th>
            <th style="width:80px;">Type</th>
            <th>Particulars</th>
            <th style="width:50px;" class="num">Fine (g)</th>
            <th style="width:60px;" class="num">Debit (&#8377;)</th>
            <th style="width:60px;" class="num">Credit (&#8377;)</th>
            <th style="width:60px;" class="num">Balance (&#8377;)</th>
          </tr>
        </thead>
        <tbody>
          <tr class="opening-row">
            <td class="center">-</td>
            <td>-</td>
            <td>Opening Balance ${y>0?D?"(Dena)":"(Lena)":""}</td>
            <td class="num">-</td>
            <td class="num">${N||""}</td>
            <td class="num">${s||""}</td>
            <td class="num bold">${L}</td>
          </tr>
  `;const et=t=>t.type==="payment"?t.paymentType==="incoming"?"Payment":"Payment Outgoing":t.type==="Purchase"?"Purchase":t.type==="Purchase Return"?"Purchase Return":t.type==="Gold Purchase"?"Gold Purchase":t.type==="Gold Purchase Return"?"Gold Pur Return":t.type==="sales"?"Sales Invoice":t.type==="sales-return"?"Sales Return":t.type==="Gold Sales"?"Gold Sales":t.type==="Gold Sales Return"?"Gold Sale Ret":t.type==="crosscut"?"Cross Cut":t.type==="credit-note"?"Credit Note":t.type==="debit-note"?"Debit Note":"-";let O=null,q=null;r.forEach(t=>{var Q,x,g,T;const v=m(t.date),u=S(t),d=p(t);f+=u,$+=d,L=Math.trunc(N+f-(s+$));let b=t.type;if(O!==null&&O!==b&&(l+=`
          <tr>
            <td colspan="7" style="height: 8px; border-top: 2px solid #000; border-left: none; border-right: none; border-bottom: none;"></td>
          </tr>
      `),O==="Purchase"&&b==="Purchase"){const c=t.invoiceNo;q!==null&&q!==c&&(l+=`
          <tr>
            <td colspan="7" style="height: 8px; border-top: 2px solid #000; border-left: none; border-right: none; border-bottom: none;"></td>
          </tr>
        `)}O=b,q=t.invoiceNo;let i="",n="-";t.type==="payment"?(i=(t.paymentType==="incoming"?"Payment In":"Payment Out")+(t.paymentNo?" - "+t.paymentNo:"")+(t.remark?" ("+t.remark+")":""),n="-"):t.type==="Purchase"?(i="Purchase"+(t.invoiceNo?" - "+t.invoiceNo:""),n=t.totalFine?Math.trunc(t.totalFine)+" g":"-"):t.type==="Purchase Return"?(i="Purchase Return"+(t.invoiceNo?" - "+t.invoiceNo:""),n=t.totalFine?Math.trunc(t.totalFine)+" g":"-"):t.type==="Gold Purchase"?(i="Gold Purchase"+(t.invoiceNo?" - "+t.invoiceNo:"")+(t.goldType?` [${t.goldType}]`:""),n=t.totalFine?Number(t.totalFine).toFixed(2)+" g":"-"):t.type==="Gold Purchase Return"?(i="Gold Pur Return"+(t.invoiceNo?" - "+t.invoiceNo:""),n=t.totalFine?Number(t.totalFine).toFixed(2)+" g":"-"):t.type==="sales"?(i="Sales"+(t.invoiceNo?" - "+t.invoiceNo:""),n=t.totalFine?Math.trunc(t.totalFine)+" g":"-"):t.type==="sales-return"?(i="Sales Return"+(t.invoiceNo?" - "+t.invoiceNo:""),n=t.totalFine?Math.trunc(t.totalFine)+" g":"-"):t.type==="Gold Sales"?(i="Gold Sales"+(t.invoiceNo?" - "+t.invoiceNo:"")+(t.goldType?` [${t.goldType}]`:""),n=t.totalFine?Number(t.totalFine).toFixed(2)+" g":"-"):t.type==="Gold Sales Return"?(i="Gold Sale Ret"+(t.invoiceNo?" - "+t.invoiceNo:""),n=t.totalFine?Number(t.totalFine).toFixed(2)+" g":"-"):t.type==="crosscut"?(i="Cross Cut: "+(t.targetSaudaNo||"-")+" ("+(t.targetSaudaType||"-")+")",n=((Q=t.details)==null?void 0:Q.reduce((c,e)=>c+(e.crosscutQuantity||0),0))+" g"):t.type==="credit-note"?(i="Credit Note"+(t.noteNo?" - "+t.noteNo:"")+(t.reason?" ("+t.reason+")":""),n=t.fine?t.fine+" g":"-"):t.type==="debit-note"&&(i="Debit Note"+(t.noteNo?" - "+t.noteNo:"")+(t.reason?" ("+t.reason+")":""),n=t.fine?t.fine+" g":"-"),l+=`
          <tr>
            <td class="center">${v}</td>
            <td>${et(t)}</td>
            <td>${i}</td>
            <td class="num">${n}</td>
            <td class="num">${u||""}</td>
            <td class="num">${d||""}</td>
            <td class="num bold">${L}</td>
          </tr>
    `,t.type==="crosscut"&&((x=t.details)==null?void 0:x.length)>0&&t.details.forEach(c=>{var G;const e=c.sourceSaudaType==="purchase",w=e?c.sourceRate:c.targetRate,z=e?c.targetRate:c.sourceRate;l+=`
          <tr>
            <td colspan="7" style="padding: 2px 8px; background: #f9f9f9; font-size: 8px;">
              <strong>Source:</strong> ${c.sourceSaudaNo||"-"} (${c.sourceSaudaType||"-"}) | 
              <strong>Qty:</strong> ${c.crosscutQuantity||"-"}g | 
              <strong>Buy Price:</strong> ₹${w?w.toLocaleString("en-IN"):"-"} | 
              <strong>Sell Price:</strong> ₹${z?z.toLocaleString("en-IN"):"-"} | 
              <strong>P/L:</strong> ₹${((G=c.profitLoss)==null?void 0:G.toLocaleString("en-IN"))||"-"}
            </td>
          </tr>
        `});const W=t.metal==="gold"||((g=t.type)==null?void 0:g.startsWith("Gold"));if((t.type==="Purchase"||t.type==="Purchase Return"||t.type==="sales"||t.type==="sales-return"||W)&&((T=t.saudaCuts)==null?void 0:T.length)>0){const c=t.saudaCuts.some(e=>e.isCrossCut);t.saudaCuts.forEach(e=>{var B,j,J,U;const w=e.ratePer||(W?10:1e3),z=e.cutFine&&e.rate?(e.cutFine*e.rate/w).toFixed(0):"-",G=e.isCrossCut&&e.crosscutQuantity&&e.rate?(e.crosscutQuantity*e.rate/w).toFixed(0):"-",C=e.saudaDate?new Date(e.saudaDate).toLocaleDateString("en-GB"):"-",k=W?`₹${((B=e.rate)==null?void 0:B.toLocaleString("en-IN"))||"-"}/10g`:`₹${((j=e.rate)==null?void 0:j.toLocaleString("en-IN"))||"-"}`;l+=`
          <tr>
            <td colspan="7" style="padding: 2px 8px; background: #fafafa; font-size: 9.5px;">
             <strong> Sauda No:</strong> ${e.saudaNo||"-"} | 
            <strong>Date:</strong> ${C} | 
            <strong>Booking:</strong> ${((J=e.quantity)==null?void 0:J.toFixed(2))||"-"}g | 
            <strong>Rate:</strong> ${k} | 
            <strong>Cut Fine:</strong> ${((U=e.cutFine)==null?void 0:U.toFixed(2))||"-"}g | 
            <strong>Amount:</strong> ₹${z}
            ${c?` | <strong>Cross Qty:</strong> ${e.isCrossCut&&e.crosscutQuantity||"-"}g`:""}
            ${c?(()=>{const V=t.type==="Purchase"||t.type==="Purchase Return",Z=V?e.rate:e.sourceRate,tt=V?e.sourceRate:e.rate;return` | <strong>Buy Price:</strong> ${e.isCrossCut&&Z?"₹"+Z.toLocaleString("en-IN"):"-"} | <strong>Sell Price:</strong> ${e.isCrossCut&&tt?"₹"+tt.toLocaleString("en-IN"):"-"}`})():""}
            ${c?` | <strong>Cross Amount:</strong> ₹${G}`:""}
          </td>
        </tr>
      `})}});const K=Math.trunc(N+f-(s+$));l+=`
          <tr class="totals-row">
            <td colspan="4" class="center">Closing Balance</td>
            <td class="num">${N+f}</td>
            <td class="num">${s+$}</td>
            <td class="num">${K!==0?K>0?"Adv jma "+K:"Bal lena "+Math.abs(K):K}</td>
          </tr>
        </tbody>
      </table>
  `;const X=[{key:"kachi",label:"Kachi Fine (कच्ची चांदी)",data:(a==null?void 0:a.kachi)||{}},{key:"chorsa-999",label:"Chorsa 999 (चौरसा चांदी)",data:(a==null?void 0:a.chorsa999)||{}},{key:"bank-9999",label:"Bank 9999 (बैंक चांदी)",data:(a==null?void 0:a.bank9999)||{}}],H=((a==null?void 0:a.uncutEntries)||[]).filter(t=>t.metal!=="gold"&&t.category!=="gold-fine");if(X.some(t=>{var v,u,d;return(Number((v=t.data)==null?void 0:v.jamaFine)||0)>0||(Number((u=t.data)==null?void 0:u.leniFine)||0)>0||Math.abs(Number((d=t.data)==null?void 0:d.netFine)||0)>.001})||H.length>0){let t=0,v=0;const u=X.map(x=>{var C,k,B;const g=Number((C=x.data)==null?void 0:C.jamaFine)||0,T=Number((k=x.data)==null?void 0:k.leniFine)||0,c=Number(((B=x.data)==null?void 0:B.netFine)??g-T)||0;t+=g,v+=T;const e=c>.001,w=c<-.001,z=e?"Jama (देनी है)":w?"Leni (लेनी है)":"Nill (बराबर)",G=e?"#047857":w?"#b91c1c":"#475569";return`
          <tr>
            <td>${x.label}</td>
            <td class="num">${g.toFixed(3)}</td>
            <td class="num">${T.toFixed(3)}</td>
            <td class="num bold" style="color: ${G};">${Math.abs(c).toFixed(3)}</td>
            <td class="bold" style="color: ${G};">${z}</td>
          </tr>
        `}).join(""),d=t-v,b=d>.001,i=d<-.001,n=b?"कुल देनी है (Jama)":i?"कुल लेनी है (Leni)":"बराबर (Nill)",W=b?"#047857":i?"#b91c1c":"#334155",Q=x=>x==="chorsa-999"?"Chorsa 999":x==="bank-9999"?"Bank 9999":x==="kachi"?"Kachi":x||"-";if(l+=`
      <div style="margin-top: 10px;">
        <div style="font-weight: bold; font-size: 12px; margin-bottom: 4px; border-bottom: 1px solid #000; padding-bottom: 2px;">
          Bina Bhav Kate Chandi Leni / Deni (बिना भाव कटी चांदी लेनी / देनी)
        </div>
        <table class="ledger-table">
          <thead>
            <tr style="background: #f1f5f9;">
              <th>Category</th>
              <th class="num">Jama / Deni (g)</th>
              <th class="num">Leni (g)</th>
              <th class="num">Net Balance (g)</th>
              <th>Status (लेनी / देनी)</th>
            </tr>
          </thead>
          <tbody>
            ${u}
            <tr class="totals-row" style="background: #f8fafc;">
              <td>Total Silver (कुल बिना भाव चांदी)</td>
              <td class="num">${t.toFixed(3)}</td>
              <td class="num">${v.toFixed(3)}</td>
              <td class="num bold" style="color: ${W};">${Math.abs(d).toFixed(3)}</td>
              <td class="bold" style="color: ${W};">${n}</td>
            </tr>
          </tbody>
        </table>
    `,H.length>0){const x=H.map(g=>{const T=g.direction==="jama",c=T?"Jama (देनी)":"Leni (लेनी)",e=T?"#047857":"#b91c1c",w=Number(g.cutFine??g.settledFine??0)||0;return`
            <tr>
              <td class="center">${m(g.date)}</td>
              <td>${g.invoiceNo||"-"}</td>
              <td>${g.type||"-"}</td>
              <td>${Q(g.category)}</td>
              <td class="num">${(Number(g.totalFine)||0).toFixed(3)}</td>
              <td class="num">${w.toFixed(3)}</td>
              <td class="num bold" style="color: ${e};">${(Number(g.uncutFine)||0).toFixed(3)}</td>
              <td class="bold" style="color: ${e};">${c}</td>
            </tr>
          `}).join("");l+=`
        <div style="margin-top: 6px; font-weight: bold; font-size: 10.5px; color: #334155;">
          Bina Bhav Entries Breakdown (${H.length} Pending)
        </div>
        <table class="ledger-table">
          <thead>
            <tr style="background: #f1f5f9;">
              <th class="center">Date</th>
              <th>Ref / Inv No</th>
              <th>Type</th>
              <th>Category</th>
              <th class="num">Total Fine (g)</th>
              <th class="num">Cut Fine (g)</th>
              <th class="num">Bina Bhav (g)</th>
              <th>Leni / Deni</th>
            </tr>
          </thead>
          <tbody>
            ${x}
          </tbody>
        </table>
      `}l+=`
      </div>
    `}const Y=[...I||[],...(h||[]).map(t=>({...t,isGold:!0,ratePer:t.ratePer||10,goldCategory:t.goldCategory||"fine"}))];if(Y.length>0){const t={kachi:{label:"Kachi Fine (कच्ची चांदी)",saudas:[],isGold:!1},"chorsa-999":{label:"Chorsa 999 (चौरसा चांदी)",saudas:[],isGold:!1},"bank-9999":{label:"Bank 9999 (बैंक चांदी)",saudas:[],isGold:!1},fine:{label:"Gold Fine 99.50 (सोना फाइन)",saudas:[],isGold:!0},kacha:{label:"Gold Kacha (सोना कच्चा)",saudas:[],isGold:!0}};Y.forEach(u=>{const d=u.goldCategory||u.saudaCategory||(u.ratePer===10?"fine":"kachi");if(!t[d]){const b=u.isGold||u.ratePer===10||!!u.goldCategory;t[d]={label:d,saudas:[],isGold:b}}t[d].saudas.push(u)});const v=Object.keys(t).filter(u=>t[u].saudas.length>0);l+=`
      <div style="margin-top: 8px;">
        <div style="font-weight: bold; font-size: 12px; margin-bottom: 4px; border-bottom: 1px solid #000; padding-bottom: 2px;">
          Pending Saudas (बाकी सौदे - Silver & Gold)
        </div>
    `,v.forEach(u=>{const d=t[u];let b=0,i=0,n=0,W=0;d.saudas.forEach(e=>{const w=parseFloat(e.quantity)||0,z=parseFloat(e.delivered)||0,G=parseFloat(e.crossQuantity)||0,C=Math.max(0,w-z-G),k=parseFloat(e.rate)||0;e.saudaType==="purchase"?(b+=C,i+=C*k):e.saudaType==="sales"&&(n+=C,W+=C*k)});const Q=b>0?Math.round(i/b):0,x=n>0?Math.round(W/n):0,g=b-n,T=Math.abs(g),c=g>0?Q:g<0?x:0;l+=`
        <div style="margin-top: 6px; margin-bottom: 6px;">
          <div style="font-weight: bold; font-size: 11px; background: #e2e8f0; padding: 3px 6px; border: 1px solid #cbd5e1;">
            Category: ${d.label} (${d.saudas.length} सौदे)
          </div>
          <table class="ledger-table">
            <thead>
              <tr>
                <th>Sauda No</th>
                <th>Date</th>
                <th>Category</th>
                <th>Type</th>
                <th class="num">Qty</th>
                <th class="num">Delivered</th>
                <th class="num">Pending (g)</th>
                <th class="num">Bhav (${d.isGold?"₹/10g":"₹"})</th>
                <th class="num">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
      `,d.saudas.forEach(e=>{const w=parseFloat(e.crossQuantity)||0,z=(parseFloat(e.delivered)||0)+w,G=Math.max(0,(parseFloat(e.quantity)||0)-z),C=parseFloat(e.rate)||0,k=d.isGold?e.ratePer||10:1e3,B=Math.trunc(G*C/k),j=e.saudaType==="purchase",J=j?"Purchase (लेनी)":e.saudaType==="sales"?"Sales (देनी)":e.saudaType||"-",U=e.goldCategory?e.goldCategory==="fine"?"Gold Fine":"Gold Kacha":e.saudaCategory==="chorsa-999"?"Chorsa 999":e.saudaCategory==="bank-9999"?"Bank 9999":"Kachi",V=e.saudaDate?m(e.saudaDate):"-";l+=`
              <tr>
                <td>${e.saudaNo||"-"}</td>
                <td>${V}</td>
                <td>${U}</td>
                <td style="font-weight: bold; color: ${j?"#1d4ed8":"#b91c1c"};">${J}</td>
                <td class="num">${e.quantity||"-"}</td>
                <td class="num">${z||"0"}</td>
                <td class="num bold">${G.toFixed(1)}</td>
                <td class="num">${C?d.isGold?`₹${C.toLocaleString("en-IN")}/10g`:`₹${C.toLocaleString("en-IN")}`:"-"}</td>
                <td class="num bold">${B?B.toLocaleString("en-IN"):"0"}</td>
              </tr>
        `}),l+=`
            </tbody>
          </table>
          <div style="margin-top: 4px; padding: 5px 8px; background: #f8fafc; border: 1px solid #333; font-size: 10.5px;">
            <div style="display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 2px;">
              <span>[${d.label}] लेनी: ${b.toFixed(1)}g @ Avg: ₹${Q.toLocaleString("en-IN")}${d.isGold?"/10g":""}</span>
              <span>देनी: ${n.toFixed(1)}g @ Avg: ₹${x.toLocaleString("en-IN")}${d.isGold?"/10g":""}</span>
            </div>
            <div style="border-top: 1px dashed #999; padding-top: 2px; font-weight: bold; font-size: 10.5px; color: ${g>0?"#1d4ed8":g<0?"#b91c1c":"#333"};">
              ${g>0?`Net [${d.label}]: ${T.toFixed(1)}g लेनी (Purchase) | Avg भाव: ₹${c.toLocaleString("en-IN")}${d.isGold?"/10g":""}`:g<0?`Net [${d.label}]: ${T.toFixed(1)}g देनी (Sales) | Avg भाव: ₹${c.toLocaleString("en-IN")}${d.isGold?"/10g":""}`:`Net [${d.label}]: 0.0g (बराबर)`}
            </div>
          </div>
        </div>
      `}),l+=`
      </div>
    `}l+=`
      <div style="margin-top: 10px; font-size: 9.5px; color: #666; text-align: right;">
        Printed: ${new Date().toLocaleString("en-GB")}
      </div>
    </body>
    </html>
  `;const A=document.createElement("iframe");A.style.position="absolute",A.style.top="-9999px",A.style.left="-9999px",document.body.appendChild(A);const _=A.contentDocument||A.contentWindow.document;return _.open(),_.write(l),_.close(),A.contentWindow.focus(),A.contentWindow.print(),setTimeout(()=>{document.body.removeChild(A)},1e3),!0}function nt(o){var $,y,D,N;const r=s=>s?new Date(s).toLocaleDateString("en-GB"):"-",R=(($=o==null?void 0:o.incoming)==null?void 0:$.payments)||[],I=((y=o==null?void 0:o.outgoing)==null?void 0:y.payments)||[],M=((D=o==null?void 0:o.incoming)==null?void 0:D.total)||0,P=((N=o==null?void 0:o.outgoing)==null?void 0:N.total)||0,E=(o==null?void 0:o.balance)||0,h=(o==null?void 0:o.cashInHand)||0,F=[];R.forEach(s=>{var L;F.push({date:s.paymentDate,particular:((L=s.partyId)==null?void 0:L.partyName)||"-",voucherType:"Receipt",voucherNo:s.paymentNo||"-",remark:s.remark||"",debit:s.amount||0,credit:0})}),I.forEach(s=>{var L;F.push({date:s.paymentDate,particular:((L=s.partyId)==null?void 0:L.partyName)||"-",voucherType:"Payment",voucherNo:s.paymentNo||"-",remark:s.remark||"",debit:0,credit:s.amount||0})}),F.sort((s,L)=>new Date(s.date)-new Date(L.date));let a=0;const l=F.map(s=>(a=a+s.debit-s.credit,{...s,balance:a}));let m="";l.forEach(s=>{m+=`
      <tr>
        <td class="center">${r(s.date)}</td>
        <td>${s.particular}${s.remark?" ("+s.remark+")":""}</td>
        <td class="center">${s.voucherType}</td>
        <td class="center">${s.voucherNo}</td>
        <td class="num">${s.debit>0?Math.trunc(s.debit):""}</td>
        <td class="num">${s.credit>0?Math.trunc(s.credit):""}</td>
        <td class="num bold">${Math.trunc(s.balance)}</td>
      </tr>
    `});const S=`
    <html>
    <head>
      <title>Cash Book</title>
      <style>
        @page {
          size: A4;
          margin: 14mm 5mm 12mm 5mm;
          @top-center { content: "Cash Book"; font-size: 9px; border-bottom: 1px solid #333; padding-bottom: 2px; }
          @bottom-center { content: "Page " counter(page); font-size: 8px; }
        }
        body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 9px; padding: 0; line-height: 1.2; }
        .ledger-header { text-align: center; margin-bottom: 6px; border-bottom: 1px solid #000; padding-bottom: 4px; }
        .ledger-header h2 { margin: 0; font-size: 13px; font-weight: normal; }
        .ledger-header .sub { margin: 2px 0 0; font-size: 9px; color: #333; }
        .ledger-table { width: 100%; border-collapse: collapse; margin-top: 4px; }
        .ledger-table th, .ledger-table td { border: 1px dotted #ccc; padding: 2px 4px; text-align: left; vertical-align: top; }
        .ledger-table th { font-weight: normal; background: none; font-size: 9px; }
        .ledger-table td { font-size: 9px; }
        .ledger-table .num { text-align: right; }
        .ledger-table .center { text-align: center; }
        .ledger-table .bold { font-weight: bold; }
        .ledger-table tbody tr:nth-child(even) { background: #f9f9f9; }
        .totals-row td { border-top: 2px solid #333; font-weight: bold; }
        .closing { margin-top: 6px; border-top: 1px solid #333; padding-top: 4px; }
        .closing table { width: 100%; border-collapse: collapse; }
        .closing td { border: none; padding: 1px 0; font-size: 9px; }
        .closing .num { text-align: right; }
      </style>
    </head>
    <body>
      <div class="ledger-header">
        <h2>Cash Book</h2>
        <div class="sub">${new Date().toLocaleDateString("en-GB")}</div>
      </div>

      <table class="ledger-table">
        <thead>
          <tr>
            <th style="width:40px;">Date</th>
            <th>Particulars</th>
            <th style="width:50px;" class="center">Type</th>
            <th style="width:70px;" class="center">Voucher No</th>
            <th style="width:60px;" class="num">Debit (&#8377;)</th>
            <th style="width:60px;" class="num">Credit (&#8377;)</th>
            <th style="width:60px;" class="num">Balance (&#8377;)</th>
          </tr>
        </thead>
        <tbody>
          ${m}
          <tr class="totals-row">
            <td colspan="4" class="center">Total</td>
            <td class="num">${Math.trunc(M)}</td>
            <td class="num">${Math.trunc(P)}</td>
            <td class="num">${Math.trunc(E)}</td>
          </tr>
        </tbody>
      </table>

      <div class="closing">
        <table>
          <tr>
            <td><strong>Total Incoming:</strong></td>
            <td class="num">&#8377;${Math.trunc(M)}</td>
          </tr>
          <tr>
            <td><strong>Total Outgoing:</strong></td>
            <td class="num">&#8377;${Math.trunc(P)}</td>
          </tr>
          <tr>
            <td><strong>Closing Balance:</strong></td>
            <td class="num">&#8377;${Math.trunc(E)}</td>
          </tr>
          <tr>
            <td><strong>Cash In Hand:</strong></td>
            <td class="num">&#8377;${Math.trunc(h)}</td>
          </tr>
        </table>
      </div>

      <div style="margin-top: 10px; font-size: 8px; color: #666; text-align: right;">
        Printed: ${new Date().toLocaleString("en-GB")}
      </div>
    </body>
    </html>
  `,p=document.createElement("iframe");p.style.position="absolute",p.style.top="-9999px",p.style.left="-9999px",document.body.appendChild(p);const f=p.contentDocument||p.contentWindow.document;return f.open(),f.write(S),f.close(),p.contentWindow.focus(),p.contentWindow.print(),setTimeout(()=>{document.body.removeChild(p)},1e3),!0}async function st(o){var m;let r="";console.log(o);const R=((m=o.partyId)==null?void 0:m.partyName)||o.partyName||"-",I=o.invoiceDate?new Date(o.invoiceDate).toLocaleDateString("en-GB"):"-",M=o.salesInvoiceNo||"SINV-"+String(o._id||o.id).padStart(4,"0"),P=o.isReturn||!1;console.log(P),r+=`
    <html>
    <head>
      <title>Sales Invoice</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: Arial, sans-serif; 
          font-size: 16px; 
          padding: 5px;
          width: 80mm;
          text-align: center;
        }
        h1 { 
          text-align: center; 
          margin-bottom: 5px; 
          font-size: 16px; 
          font-weight: bold;
        }
        .header { margin-bottom: 10px; }
        p { margin: 2px 0; font-size: 14px; font-weight: bold; }
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-bottom: 10px; 
        }
        th, td { 
          padding: 2px; 
          text-align: left; 
          font-size: 12px;
          font-weight: 700;
        }
        th { 
          background-color: #f2f2f2; 
          font-weight: bold; 
        }
        .total-section { margin-top: 10px; }
        .footer { margin-top: 10px; font-size: 10px; text-align: center; }
        @media print {
          body { padding: 0; }
          @page {
            size: 80mm auto;
            margin: 0;
          }
        }
      </style>
    </head>
    <body>
      <h1>${P?"SALES RETURN":"Sales Invoice"}</h1>
      <div class="header">
        <p>Name: ${R}</p>
        <p>Date: ${I}</p>
        <p>Invoice No: ${M}</p>
      </div>
  `,r+='<hr style="border: 1px solid #ddd; margin: 5px 0;">',r+=`
    <table>
      <thead>
        <tr>
          <th>Sr</th>
          <th>Pagga</th>
          <th>Wt(g)</th>
          <th>Touch</th>
          <th>Fine(g)</th>
        </tr>
      </thead>
      <tbody>
  `;const E=o.paggaIds||[];let h=0,F=0;E.forEach((S,p)=>{const f=parseFloat(S.weight)||0,$=parseFloat(S.touch)||0,y=f*$/100,D=y%1,N=Math.floor(y)+(D<.45?0:D<.9?.5:1);h+=f,F+=N,r+=`
      <tr>
        <td>${p+1}</td>
        <td>${S.paggaNo||"-"}</td>
        <td>${f.toFixed(2)}</td>
        <td>${$.toFixed(2)}</td>
        <td>${N.toFixed(2)}</td>
      </tr>
    `}),r+=`
      </tbody>
    </table>
  `,r+='<hr style="border: 1px solid #ddd; margin: 5px 0;">',r+=`
    <div class="total-section">
      <p style="font-weight: 500; font-size: 12px;">Gross Wt: ${h.toFixed(2)}g</p>
      <p>Total Fine: ${F.toFixed(2)}g</p>
    </div>
  `,r+='<hr style="border: 1px solid #ddd; margin: 10px 0;">',r+='<div class="footer">Thank you for your business!</div>',r+=`
    </body>
    </html>
  `;const a=document.createElement("iframe");a.style.position="absolute",a.style.top="-9999px",a.style.left="-9999px",document.body.appendChild(a);const l=a.contentDocument||a.contentWindow.document;return l.open(),l.write(r),l.close(),a.contentWindow.focus(),a.contentWindow.print(),setTimeout(()=>{document.body.removeChild(a)},1e3),!0}async function dt(o){var m,S;let r="";const R=((m=o.partyId)==null?void 0:m.partyName)||o.partyName||"-",I=o.invoiceDate?new Date(o.invoiceDate).toLocaleDateString("en-GB"):"-",M=o.invoiceNo||"INV-"+String(o.id).padStart(4,"0"),P=o.isReturn||!1;r+=`
    <html>
    <head>
      <title>Invoice</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: Arial, sans-serif; 
          font-size: 16px; 
          padding: 5px;
          width: 80mm;
          text-align: center;
        }
        h1 { 
          text-align: center; 
          margin-bottom: 5px; 
          font-size: 16px; 
          font-weight: bold;
        }
        .header { margin-bottom: 10px; }
        p { margin: 2px 0; font-size: 14px; font-weight: bold; }
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-bottom: 10px; 
        }
        th, td { 
          padding: 2px; 
          text-align: left; 
          font-size: 12px;
          font-weight: 700;
        }
        th { 
          background-color: #f2f2f2; 
          font-weight: bold; 
        }
        .total-section { margin-top: 10px; }
        .footer { margin-top: 10px; font-size: 10px; text-align: center; }
        @media print {
          body { padding: 0; }
          @page {
            size: 80mm auto;
            margin: 0;
          }
        }
      </style>
    </head>
    <body>
      <h1>BR JEWELLERS - ${P?"Purchase Return":"Purchase Invoice"}</h1>
      <div class="header">
        <p>Name: ${R}</p>
        <p>Date: ${I}</p>
        <p>Invoice No: ${M}</p>
      </div>
  `,r+='<hr style="border: 1px solid #ddd; margin: 5px 0;">',r+=`
    <table>
      <thead>
        <tr>
          <th>Sr</th>
          <th>Pagga</th>
          <th>Wt(g)</th>
          <th>Touch</th>
          <th>Fine(g)</th>
        </tr>
      </thead>
      <tbody>
  `;const E=((S=o.items)==null?void 0:S.filter(p=>p.paggaNo||p.weight||p.touch||p.fine))||[];let h=0,F=0;E.forEach((p,f)=>{const $=parseFloat(p.weight)||0,y=parseFloat(p.touch)||0,D=$*y/100,N=D%1,s=Math.floor(D)+(N<.45?0:N<.9?.5:1);h+=$,F+=s,r+=`
      <tr>
        <td>${f+1}</td>
        <td>${p.paggaNo||"-"}</td>
        <td>${$.toFixed(2)}</td>
        <td>${y.toFixed(2)}</td>
        <td>${s.toFixed(2)}</td>
      </tr>
    `}),r+=`
      </tbody>
    </table>
  `,r+='<hr style="border: 1px solid #ddd; margin: 5px 0;">',r+=`
    <div class="total-section">
      <p style="font-weight: 500; font-size: 12px;">Gross Wt: ${h.toFixed(2)}g</p>
      <p>Total Fine: ${F.toFixed(2)}g</p>
    </div>
  `,r+='<hr style="border: 1px solid #ddd; margin: 10px 0;">',r+='<div class="footer">Thank you for your business!</div>',r+=`
    </body>
    </html>
  `;const a=document.createElement("iframe");a.style.position="absolute",a.style.top="-9999px",a.style.left="-9999px",document.body.appendChild(a);const l=a.contentDocument||a.contentWindow.document;return l.open(),l.write(r),l.close(),a.contentWindow.focus(),a.contentWindow.print(),setTimeout(()=>{document.body.removeChild(a)},1e3),!0}function it(o){const r=((o==null?void 0:o.puggas)||[]).filter(a=>!a.isPurchaseReturn),R=r.length,I=r.reduce((a,l)=>a+(Number(l.weight)||0),0),M=r.reduce((a,l)=>a+(Number(l.fine)||0),0);let P="";r.forEach((a,l)=>{const m=parseFloat(a.weight)||0,S=parseFloat(a.touch)||0,p=a.fine?parseFloat(a.fine):m*S/100,f=p%1,$=Math.floor(p)+(f<.45?0:f<.9?.5:1),y=a.boughtFrom||a.partyName||"-";P+=`
      <tr>
        <td>${l+1}</td>
        <td>${a.paggaNo||"-"}</td>
        <td>${m.toFixed(2)}</td>
        <td>${S.toFixed(2)}</td>
        <td>${$.toFixed(2)}</td>
        <td>${y}</td>
      </tr>
    `});const E=`
    <html>
    <head>
      <title>Kachi Stock</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 8px; padding: 4px; line-height: 1.1; }
        h1 { text-align: center; margin: 0 0 2px; font-size: 11px; }
        p { margin: 1px 0; }
        .header { margin-bottom: 3px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 3px; }
        th, td { border: 1px solid #ddd; padding: 1px 2px; text-align: left; }
        th { background-color: #f2f2f2; font-weight: bold; }
        .section-title { font-weight: bold; margin-top: 4px; margin-bottom: 2px; }
        .total-section { margin-top: 5px; }
        .small-font { font-size: 7px; }
        @media print {
          body { padding: 0; }
        }
      </style>
    </head>
    <body>
      <h1>BR JEWELLERS - Kachi Stock</h1>
      <div class="header">
        <p><strong>Report:</strong> Kachi Stock (Available Paggas)</p>
        <p><strong>Date:</strong> ${new Date().toLocaleDateString("en-GB")}</p>
        <p><strong>Total Paggas in Stock:</strong> ${R}</p>
      </div>

      <div class="section-title">KACHI STOCK ITEMS</div>
      <table>
        <thead>
          <tr>
            <th>Sr</th>
            <th>Pagga No</th>
            <th>Weight(g)</th>
            <th>Touch</th>
            <th>Fine(g)</th>
            <th>Received From</th>
          </tr>
        </thead>
        <tbody>
          ${P||'<tr><td colspan="6" style="text-align:center;">No kachi stock records found</td></tr>'}
        </tbody>
      </table>

      <div class="section-title total-section">TOTAL</div>
      <table>
        <tbody>
          <tr>
            <td><strong>Total Paggas</strong></td>
            <td>${R} Pcs</td>
          </tr>
          <tr>
            <td><strong>Total Weight</strong></td>
            <td>${I.toFixed(2)}g</td>
          </tr>
          <tr>
            <td><strong>Total Fine</strong></td>
            <td>${M.toFixed(2)}g</td>
          </tr>
        </tbody>
      </table>
      <p style="margin-top: 25px; color: #666;">Printed: ${new Date().toLocaleString("en-GB")}</p>
    </body>
    </html>
  `,h=document.createElement("iframe");h.style.position="absolute",h.style.top="-9999px",h.style.left="-9999px",document.body.appendChild(h);const F=h.contentDocument||h.contentWindow.document;return F.open(),F.write(E),F.close(),h.contentWindow.focus(),h.contentWindow.print(),setTimeout(()=>{document.body.contains(h)&&document.body.removeChild(h)},1e3),!0}export{st as a,it as b,at as c,nt as d,dt as p};
