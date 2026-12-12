async function Y(o,d,D,M,S,v,z,p){let r="";const n=t=>t?new Date(t).toLocaleDateString("en-GB"):"-",m=t=>{var R,u,l,b;return t.type==="payment"?t.paymentType==="incoming"?Math.trunc(t.amount||0):0:t.type==="Purchase"?t.amount?Math.trunc(t.amount):((R=t.saudaCuts)==null?void 0:R.reduce((i,a)=>i+Math.trunc(a.cutFine*a.rate/1e3),0))||0:t.type==="Gold Purchase"?Math.trunc(t.totalAmount||t.amount||((u=t.saudaCuts)==null?void 0:u.reduce((i,a)=>i+Math.trunc(a.cutFine*a.rate/(a.ratePer||10)),0))||0):t.type==="crosscut"?t.creditDebitType==="debit"?Math.abs(Math.trunc(t.totalProfitLoss||0)):0:t.type==="sales-return"?((l=t.saudaCuts)==null?void 0:l.reduce((i,a)=>i+Math.trunc(a.cutFine*a.rate/1e3),0))||0:t.type==="Gold Sales Return"?Math.trunc(t.totalAmount||t.amount||((b=t.saudaCuts)==null?void 0:b.reduce((i,a)=>i+Math.trunc(a.cutFine*a.rate/(a.ratePer||10)),0))||0):t.type==="debit-note"?Math.trunc(t.amount||0):0},w=t=>{var R,u,l,b;return t.type==="payment"?t.paymentType==="outgoing"?Math.trunc(t.amount||0):0:t.type==="sales"?((R=t.saudaCuts)==null?void 0:R.reduce((i,a)=>i+Math.trunc(a.cutFine*a.rate/1e3),0))||0:t.type==="Gold Sales"?Math.trunc(t.totalAmount||t.amount||((u=t.saudaCuts)==null?void 0:u.reduce((i,a)=>i+Math.trunc(a.cutFine*a.rate/(a.ratePer||10)),0))||0):t.type==="crosscut"?t.creditDebitType==="credit"?Math.abs(Math.trunc(t.totalProfitLoss||0)):0:t.type==="sales-return"||t.type==="Gold Sales Return"?0:t.type==="Purchase Return"?t.amount?Math.trunc(t.amount):((l=t.saudaCuts)==null?void 0:l.reduce((i,a)=>i+Math.trunc(a.cutFine*a.rate/1e3),0))||0:t.type==="Gold Purchase Return"?Math.trunc(t.totalAmount||t.amount||((b=t.saudaCuts)==null?void 0:b.reduce((i,a)=>i+Math.trunc(a.cutFine*a.rate/(a.ratePer||10)),0))||0):t.type==="credit-note"?Math.trunc(t.amount||0):0};console.log(D);let f=0,c=0;const h=Math.abs(Math.trunc((o==null?void 0:o.openingBalance)||0)),$=(o==null?void 0:o.openingBalanceType)==="dena",x=h>0&&$?h:0,y=h>0&&!$?h:0;let N=x-y;r+=`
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
        <div class="sub">${S&&v?n(S)+" to "+n(v):"Ledger Statement"}</div>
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
            <td>Opening Balance ${h>0?$?"(Dena)":"(Lena)":""}</td>
            <td class="num">-</td>
            <td class="num">${x||""}</td>
            <td class="num">${y||""}</td>
            <td class="num bold">${N}</td>
          </tr>
  `;const s=t=>t.type==="payment"?t.paymentType==="incoming"?"Payment":"Payment Outgoing":t.type==="Purchase"?"Purchase":t.type==="Purchase Return"?"Purchase Return":t.type==="Gold Purchase"?"Gold Purchase":t.type==="Gold Purchase Return"?"Gold Pur Return":t.type==="sales"?"Sales Invoice":t.type==="sales-return"?"Sales Return":t.type==="Gold Sales"?"Gold Sales":t.type==="Gold Sales Return"?"Gold Sale Ret":t.type==="crosscut"?"Cross Cut":t.type==="credit-note"?"Credit Note":t.type==="debit-note"?"Debit Note":"-";let F=null,q=null;d.forEach(t=>{var W,Q,G,K;const R=n(t.date),u=m(t),l=w(t);f+=u,c+=l,N=Math.trunc(x+f-(y+c));let b=t.type;if(F!==null&&F!==b&&(r+=`
          <tr>
            <td colspan="7" style="height: 8px; border-top: 2px solid #000; border-left: none; border-right: none; border-bottom: none;"></td>
          </tr>
      `),F==="Purchase"&&b==="Purchase"){const g=t.invoiceNo;q!==null&&q!==g&&(r+=`
          <tr>
            <td colspan="7" style="height: 8px; border-top: 2px solid #000; border-left: none; border-right: none; border-bottom: none;"></td>
          </tr>
        `)}F=b,q=t.invoiceNo;let i="",a="-";t.type==="payment"?(i=(t.paymentType==="incoming"?"Payment In":"Payment Out")+(t.paymentNo?" - "+t.paymentNo:"")+(t.remark?" ("+t.remark+")":""),a="-"):t.type==="Purchase"?(i="Purchase"+(t.invoiceNo?" - "+t.invoiceNo:""),a=t.totalFine?Math.trunc(t.totalFine)+" g":"-"):t.type==="Purchase Return"?(i="Purchase Return"+(t.invoiceNo?" - "+t.invoiceNo:""),a=t.totalFine?Math.trunc(t.totalFine)+" g":"-"):t.type==="Gold Purchase"?(i="Gold Purchase"+(t.invoiceNo?" - "+t.invoiceNo:"")+(t.goldType?` [${t.goldType}]`:""),a=t.totalFine?Number(t.totalFine).toFixed(2)+" g":"-"):t.type==="Gold Purchase Return"?(i="Gold Pur Return"+(t.invoiceNo?" - "+t.invoiceNo:""),a=t.totalFine?Number(t.totalFine).toFixed(2)+" g":"-"):t.type==="sales"?(i="Sales"+(t.invoiceNo?" - "+t.invoiceNo:""),a=t.totalFine?Math.trunc(t.totalFine)+" g":"-"):t.type==="sales-return"?(i="Sales Return"+(t.invoiceNo?" - "+t.invoiceNo:""),a=t.totalFine?Math.trunc(t.totalFine)+" g":"-"):t.type==="Gold Sales"?(i="Gold Sales"+(t.invoiceNo?" - "+t.invoiceNo:"")+(t.goldType?` [${t.goldType}]`:""),a=t.totalFine?Number(t.totalFine).toFixed(2)+" g":"-"):t.type==="Gold Sales Return"?(i="Gold Sale Ret"+(t.invoiceNo?" - "+t.invoiceNo:""),a=t.totalFine?Number(t.totalFine).toFixed(2)+" g":"-"):t.type==="crosscut"?(i="Cross Cut: "+(t.targetSaudaNo||"-")+" ("+(t.targetSaudaType||"-")+")",a=((W=t.details)==null?void 0:W.reduce((g,e)=>g+(e.crosscutQuantity||0),0))+" g"):t.type==="credit-note"?(i="Credit Note"+(t.noteNo?" - "+t.noteNo:"")+(t.reason?" ("+t.reason+")":""),a=t.fine?t.fine+" g":"-"):t.type==="debit-note"&&(i="Debit Note"+(t.noteNo?" - "+t.noteNo:"")+(t.reason?" ("+t.reason+")":""),a=t.fine?t.fine+" g":"-"),r+=`
          <tr>
            <td class="center">${R}</td>
            <td>${s(t)}</td>
            <td>${i}</td>
            <td class="num">${a}</td>
            <td class="num">${u||""}</td>
            <td class="num">${l||""}</td>
            <td class="num bold">${N}</td>
          </tr>
    `,t.type==="crosscut"&&((Q=t.details)==null?void 0:Q.length)>0&&t.details.forEach(g=>{var C;const e=g.sourceSaudaType==="purchase",T=e?g.sourceRate:g.targetRate,P=e?g.targetRate:g.sourceRate;r+=`
          <tr>
            <td colspan="7" style="padding: 2px 8px; background: #f9f9f9; font-size: 8px;">
              <strong>Source:</strong> ${g.sourceSaudaNo||"-"} (${g.sourceSaudaType||"-"}) | 
              <strong>Qty:</strong> ${g.crosscutQuantity||"-"}g | 
              <strong>Buy Price:</strong> ₹${T?T.toLocaleString("en-IN"):"-"} | 
              <strong>Sell Price:</strong> ₹${P?P.toLocaleString("en-IN"):"-"} | 
              <strong>P/L:</strong> ₹${((C=g.profitLoss)==null?void 0:C.toLocaleString("en-IN"))||"-"}
            </td>
          </tr>
        `});const A=t.metal==="gold"||((G=t.type)==null?void 0:G.startsWith("Gold"));if((t.type==="Purchase"||t.type==="Purchase Return"||t.type==="sales"||t.type==="sales-return"||A)&&((K=t.saudaCuts)==null?void 0:K.length)>0){const g=t.saudaCuts.some(e=>e.isCrossCut);t.saudaCuts.forEach(e=>{var O,B,H,U;const T=e.ratePer||(A?10:1e3),P=e.cutFine&&e.rate?(e.cutFine*e.rate/T).toFixed(0):"-",C=e.isCrossCut&&e.crosscutQuantity&&e.rate?(e.crosscutQuantity*e.rate/T).toFixed(0):"-",L=e.saudaDate?new Date(e.saudaDate).toLocaleDateString("en-GB"):"-",k=A?`₹${((O=e.rate)==null?void 0:O.toLocaleString("en-IN"))||"-"}/10g`:`₹${((B=e.rate)==null?void 0:B.toLocaleString("en-IN"))||"-"}`;r+=`
          <tr>
            <td colspan="7" style="padding: 2px 8px; background: #fafafa; font-size: 9.5px;">
             <strong> Sauda No:</strong> ${e.saudaNo||"-"} | 
            <strong>Date:</strong> ${L} | 
            <strong>Booking:</strong> ${((H=e.quantity)==null?void 0:H.toFixed(2))||"-"}g | 
            <strong>Rate:</strong> ${k} | 
            <strong>Cut Fine:</strong> ${((U=e.cutFine)==null?void 0:U.toFixed(2))||"-"}g | 
            <strong>Amount:</strong> ₹${P}
            ${g?` | <strong>Cross Qty:</strong> ${e.isCrossCut&&e.crosscutQuantity||"-"}g`:""}
            ${g?(()=>{const J=t.type==="Purchase"||t.type==="Purchase Return",_=J?e.rate:e.sourceRate,X=J?e.sourceRate:e.rate;return` | <strong>Buy Price:</strong> ${e.isCrossCut&&_?"₹"+_.toLocaleString("en-IN"):"-"} | <strong>Sell Price:</strong> ${e.isCrossCut&&X?"₹"+X.toLocaleString("en-IN"):"-"}`})():""}
            ${g?` | <strong>Cross Amount:</strong> ₹${C}`:""}
          </td>
        </tr>
      `})}});const E=Math.trunc(x+f-(y+c));r+=`
          <tr class="totals-row">
            <td colspan="4" class="center">Closing Balance</td>
            <td class="num">${x+f}</td>
            <td class="num">${y+c}</td>
            <td class="num">${E!==0?E>0?"Adv jma "+E:"Bal lena "+Math.abs(E):E}</td>
          </tr>
        </tbody>
      </table>
  `;const j=[...M||[],...(p||[]).map(t=>({...t,isGold:!0,ratePer:t.ratePer||10,goldCategory:t.goldCategory||"fine"}))];if(j.length>0){const t={kachi:{label:"Kachi Fine (कच्ची चांदी)",saudas:[],isGold:!1},"chorsa-999":{label:"Chorsa 999 (चौरसा चांदी)",saudas:[],isGold:!1},"bank-9999":{label:"Bank 9999 (बैंक चांदी)",saudas:[],isGold:!1},fine:{label:"Gold Fine 99.50 (सोना फाइन)",saudas:[],isGold:!0},kacha:{label:"Gold Kacha (सोना कच्चा)",saudas:[],isGold:!0}};j.forEach(u=>{const l=u.goldCategory||u.saudaCategory||(u.ratePer===10?"fine":"kachi");if(!t[l]){const b=u.isGold||u.ratePer===10||!!u.goldCategory;t[l]={label:l,saudas:[],isGold:b}}t[l].saudas.push(u)});const R=Object.keys(t).filter(u=>t[u].saudas.length>0);r+=`
      <div style="margin-top: 8px;">
        <div style="font-weight: bold; font-size: 12px; margin-bottom: 4px; border-bottom: 1px solid #000; padding-bottom: 2px;">
          Pending Saudas (बाकी सौदे - Silver & Gold)
        </div>
    `,R.forEach(u=>{const l=t[u];let b=0,i=0,a=0,A=0;l.saudas.forEach(e=>{const T=parseFloat(e.quantity)||0,P=parseFloat(e.delivered)||0,C=Math.max(0,T-P),L=parseFloat(e.rate)||0;e.saudaType==="purchase"?(b+=C,i+=C*L):e.saudaType==="sales"&&(a+=C,A+=C*L)});const W=b>0?Math.round(i/b):0,Q=a>0?Math.round(A/a):0,G=b-a,K=Math.abs(G),g=G>0?W:G<0?Q:0;r+=`
        <div style="margin-top: 6px; margin-bottom: 6px;">
          <div style="font-weight: bold; font-size: 11px; background: #e2e8f0; padding: 3px 6px; border: 1px solid #cbd5e1;">
            Category: ${l.label} (${l.saudas.length} सौदे)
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
                <th class="num">Bhav (${l.isGold?"₹/10g":"₹"})</th>
                <th class="num">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
      `,l.saudas.forEach(e=>{const T=Math.max(0,(parseFloat(e.quantity)||0)-(parseFloat(e.delivered)||0)),P=parseFloat(e.rate)||0,C=l.isGold?e.ratePer||10:1e3,L=Math.trunc(T*P/C),k=e.saudaType==="purchase",O=k?"Purchase (लेनी)":e.saudaType==="sales"?"Sales (देनी)":e.saudaType||"-",B=e.goldCategory?e.goldCategory==="fine"?"Gold Fine":"Gold Kacha":e.saudaCategory==="chorsa-999"?"Chorsa 999":e.saudaCategory==="bank-9999"?"Bank 9999":"Kachi",H=e.saudaDate?n(e.saudaDate):"-";r+=`
              <tr>
                <td>${e.saudaNo||"-"}</td>
                <td>${H}</td>
                <td>${B}</td>
                <td style="font-weight: bold; color: ${k?"#1d4ed8":"#b91c1c"};">${O}</td>
                <td class="num">${e.quantity||"-"}</td>
                <td class="num">${e.delivered||"0"}</td>
                <td class="num bold">${T.toFixed(1)}</td>
                <td class="num">${P?l.isGold?`₹${P.toLocaleString("en-IN")}/10g`:`₹${P.toLocaleString("en-IN")}`:"-"}</td>
                <td class="num bold">${L?L.toLocaleString("en-IN"):"0"}</td>
              </tr>
        `}),r+=`
            </tbody>
          </table>
          <div style="margin-top: 4px; padding: 5px 8px; background: #f8fafc; border: 1px solid #333; font-size: 10.5px;">
            <div style="display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 2px;">
              <span>[${l.label}] लेनी: ${b.toFixed(1)}g @ Avg: ₹${W.toLocaleString("en-IN")}${l.isGold?"/10g":""}</span>
              <span>देनी: ${a.toFixed(1)}g @ Avg: ₹${Q.toLocaleString("en-IN")}${l.isGold?"/10g":""}</span>
            </div>
            <div style="border-top: 1px dashed #999; padding-top: 2px; font-weight: bold; font-size: 10.5px; color: ${G>0?"#1d4ed8":G<0?"#b91c1c":"#333"};">
              ${G>0?`Net [${l.label}]: ${K.toFixed(1)}g लेनी (Purchase) | Avg भाव: ₹${g.toLocaleString("en-IN")}${l.isGold?"/10g":""}`:G<0?`Net [${l.label}]: ${K.toFixed(1)}g देनी (Sales) | Avg भाव: ₹${g.toLocaleString("en-IN")}${l.isGold?"/10g":""}`:`Net [${l.label}]: 0.0g (बराबर)`}
            </div>
          </div>
        </div>
      `}),r+=`
      </div>
    `}r+=`
      <div style="margin-top: 10px; font-size: 9.5px; color: #666; text-align: right;">
        Printed: ${new Date().toLocaleString("en-GB")}
      </div>
    </body>
    </html>
  `;const I=document.createElement("iframe");I.style.position="absolute",I.style.top="-9999px",I.style.left="-9999px",document.body.appendChild(I);const V=I.contentDocument||I.contentWindow.document;return V.open(),V.write(r),V.close(),I.contentWindow.focus(),I.contentWindow.print(),setTimeout(()=>{document.body.removeChild(I)},1e3),!0}function Z(o){var $,x,y,N;const d=s=>s?new Date(s).toLocaleDateString("en-GB"):"-",D=(($=o==null?void 0:o.incoming)==null?void 0:$.payments)||[],M=((x=o==null?void 0:o.outgoing)==null?void 0:x.payments)||[],S=((y=o==null?void 0:o.incoming)==null?void 0:y.total)||0,v=((N=o==null?void 0:o.outgoing)==null?void 0:N.total)||0,z=(o==null?void 0:o.balance)||0,p=(o==null?void 0:o.cashInHand)||0,r=[];D.forEach(s=>{var F;r.push({date:s.paymentDate,particular:((F=s.partyId)==null?void 0:F.partyName)||"-",voucherType:"Receipt",voucherNo:s.paymentNo||"-",remark:s.remark||"",debit:s.amount||0,credit:0})}),M.forEach(s=>{var F;r.push({date:s.paymentDate,particular:((F=s.partyId)==null?void 0:F.partyName)||"-",voucherType:"Payment",voucherNo:s.paymentNo||"-",remark:s.remark||"",debit:0,credit:s.amount||0})}),r.sort((s,F)=>new Date(s.date)-new Date(F.date));let n=0;const m=r.map(s=>(n=n+s.debit-s.credit,{...s,balance:n}));let w="";m.forEach(s=>{w+=`
      <tr>
        <td class="center">${d(s.date)}</td>
        <td>${s.particular}${s.remark?" ("+s.remark+")":""}</td>
        <td class="center">${s.voucherType}</td>
        <td class="center">${s.voucherNo}</td>
        <td class="num">${s.debit>0?Math.trunc(s.debit):""}</td>
        <td class="num">${s.credit>0?Math.trunc(s.credit):""}</td>
        <td class="num bold">${Math.trunc(s.balance)}</td>
      </tr>
    `});const f=`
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
          ${w}
          <tr class="totals-row">
            <td colspan="4" class="center">Total</td>
            <td class="num">${Math.trunc(S)}</td>
            <td class="num">${Math.trunc(v)}</td>
            <td class="num">${Math.trunc(z)}</td>
          </tr>
        </tbody>
      </table>

      <div class="closing">
        <table>
          <tr>
            <td><strong>Total Incoming:</strong></td>
            <td class="num">&#8377;${Math.trunc(S)}</td>
          </tr>
          <tr>
            <td><strong>Total Outgoing:</strong></td>
            <td class="num">&#8377;${Math.trunc(v)}</td>
          </tr>
          <tr>
            <td><strong>Closing Balance:</strong></td>
            <td class="num">&#8377;${Math.trunc(z)}</td>
          </tr>
          <tr>
            <td><strong>Cash In Hand:</strong></td>
            <td class="num">&#8377;${Math.trunc(p)}</td>
          </tr>
        </table>
      </div>

      <div style="margin-top: 10px; font-size: 8px; color: #666; text-align: right;">
        Printed: ${new Date().toLocaleString("en-GB")}
      </div>
    </body>
    </html>
  `,c=document.createElement("iframe");c.style.position="absolute",c.style.top="-9999px",c.style.left="-9999px",document.body.appendChild(c);const h=c.contentDocument||c.contentWindow.document;return h.open(),h.write(f),h.close(),c.contentWindow.focus(),c.contentWindow.print(),setTimeout(()=>{document.body.removeChild(c)},1e3),!0}async function tt(o){var w;let d="";console.log(o);const D=((w=o.partyId)==null?void 0:w.partyName)||o.partyName||"-",M=o.invoiceDate?new Date(o.invoiceDate).toLocaleDateString("en-GB"):"-",S=o.salesInvoiceNo||"SINV-"+String(o._id||o.id).padStart(4,"0"),v=o.isReturn||!1;console.log(v),d+=`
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
      <h1>${v?"SALES RETURN":"Sales Invoice"}</h1>
      <div class="header">
        <p>Name: ${D}</p>
        <p>Date: ${M}</p>
        <p>Invoice No: ${S}</p>
      </div>
  `,d+='<hr style="border: 1px solid #ddd; margin: 5px 0;">',d+=`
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
  `;const z=o.paggaIds||[];let p=0,r=0;z.forEach((f,c)=>{const h=parseFloat(f.weight)||0,$=parseFloat(f.touch)||0,x=h*$/100,y=x%1,N=Math.floor(x)+(y<.45?0:y<.9?.5:1);p+=h,r+=N,d+=`
      <tr>
        <td>${c+1}</td>
        <td>${f.paggaNo||"-"}</td>
        <td>${h.toFixed(2)}</td>
        <td>${$.toFixed(2)}</td>
        <td>${N.toFixed(2)}</td>
      </tr>
    `}),d+=`
      </tbody>
    </table>
  `,d+='<hr style="border: 1px solid #ddd; margin: 5px 0;">',d+=`
    <div class="total-section">
      <p style="font-weight: 500; font-size: 12px;">Gross Wt: ${p.toFixed(2)}g</p>
      <p>Total Fine: ${r.toFixed(2)}g</p>
    </div>
  `,d+='<hr style="border: 1px solid #ddd; margin: 10px 0;">',d+='<div class="footer">Thank you for your business!</div>',d+=`
    </body>
    </html>
  `;const n=document.createElement("iframe");n.style.position="absolute",n.style.top="-9999px",n.style.left="-9999px",document.body.appendChild(n);const m=n.contentDocument||n.contentWindow.document;return m.open(),m.write(d),m.close(),n.contentWindow.focus(),n.contentWindow.print(),setTimeout(()=>{document.body.removeChild(n)},1e3),!0}async function et(o){var w,f;let d="";const D=((w=o.partyId)==null?void 0:w.partyName)||o.partyName||"-",M=o.invoiceDate?new Date(o.invoiceDate).toLocaleDateString("en-GB"):"-",S=o.invoiceNo||"INV-"+String(o.id).padStart(4,"0"),v=o.isReturn||!1;d+=`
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
      <h1>BR JEWELLERS - ${v?"Purchase Return":"Purchase Invoice"}</h1>
      <div class="header">
        <p>Name: ${D}</p>
        <p>Date: ${M}</p>
        <p>Invoice No: ${S}</p>
      </div>
  `,d+='<hr style="border: 1px solid #ddd; margin: 5px 0;">',d+=`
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
  `;const z=((f=o.items)==null?void 0:f.filter(c=>c.paggaNo||c.weight||c.touch||c.fine))||[];let p=0,r=0;z.forEach((c,h)=>{const $=parseFloat(c.weight)||0,x=parseFloat(c.touch)||0,y=$*x/100,N=y%1,s=Math.floor(y)+(N<.45?0:N<.9?.5:1);p+=$,r+=s,d+=`
      <tr>
        <td>${h+1}</td>
        <td>${c.paggaNo||"-"}</td>
        <td>${$.toFixed(2)}</td>
        <td>${x.toFixed(2)}</td>
        <td>${s.toFixed(2)}</td>
      </tr>
    `}),d+=`
      </tbody>
    </table>
  `,d+='<hr style="border: 1px solid #ddd; margin: 5px 0;">',d+=`
    <div class="total-section">
      <p style="font-weight: 500; font-size: 12px;">Gross Wt: ${p.toFixed(2)}g</p>
      <p>Total Fine: ${r.toFixed(2)}g</p>
    </div>
  `,d+='<hr style="border: 1px solid #ddd; margin: 10px 0;">',d+='<div class="footer">Thank you for your business!</div>',d+=`
    </body>
    </html>
  `;const n=document.createElement("iframe");n.style.position="absolute",n.style.top="-9999px",n.style.left="-9999px",document.body.appendChild(n);const m=n.contentDocument||n.contentWindow.document;return m.open(),m.write(d),m.close(),n.contentWindow.focus(),n.contentWindow.print(),setTimeout(()=>{document.body.removeChild(n)},1e3),!0}function ot(o){const d=((o==null?void 0:o.puggas)||[]).filter(n=>!n.isPurchaseReturn),D=d.length,M=d.reduce((n,m)=>n+(Number(m.weight)||0),0),S=d.reduce((n,m)=>n+(Number(m.fine)||0),0);let v="";d.forEach((n,m)=>{const w=parseFloat(n.weight)||0,f=parseFloat(n.touch)||0,c=n.fine?parseFloat(n.fine):w*f/100,h=c%1,$=Math.floor(c)+(h<.45?0:h<.9?.5:1),x=n.boughtFrom||n.partyName||"-";v+=`
      <tr>
        <td>${m+1}</td>
        <td>${n.paggaNo||"-"}</td>
        <td>${w.toFixed(2)}</td>
        <td>${f.toFixed(2)}</td>
        <td>${$.toFixed(2)}</td>
        <td>${x}</td>
      </tr>
    `});const z=`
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
        <p><strong>Total Paggas in Stock:</strong> ${D}</p>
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
          ${v||'<tr><td colspan="6" style="text-align:center;">No kachi stock records found</td></tr>'}
        </tbody>
      </table>

      <div class="section-title total-section">TOTAL</div>
      <table>
        <tbody>
          <tr>
            <td><strong>Total Paggas</strong></td>
            <td>${D} Pcs</td>
          </tr>
          <tr>
            <td><strong>Total Weight</strong></td>
            <td>${M.toFixed(2)}g</td>
          </tr>
          <tr>
            <td><strong>Total Fine</strong></td>
            <td>${S.toFixed(2)}g</td>
          </tr>
        </tbody>
      </table>
      <p style="margin-top: 25px; color: #666;">Printed: ${new Date().toLocaleString("en-GB")}</p>
    </body>
    </html>
  `,p=document.createElement("iframe");p.style.position="absolute",p.style.top="-9999px",p.style.left="-9999px",document.body.appendChild(p);const r=p.contentDocument||p.contentWindow.document;return r.open(),r.write(z),r.close(),p.contentWindow.focus(),p.contentWindow.print(),setTimeout(()=>{document.body.contains(p)&&document.body.removeChild(p)},1e3),!0}export{tt as a,ot as b,Y as c,Z as d,et as p};
