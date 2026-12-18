import{U as Me,r as N,B as e}from"./vendor-UKnYS2Ok.js";import{y as me}from"./toastify-CS0d0PNp.js";import{r as Ie}from"./reportService-BRR_h14q.js";import{c as Te,a as we}from"./whatsappHelper-CxsYV3qV.js";import{u as Re,g as ye}from"./index-BlpQy-5Z.js";import{a as Ce,P as Z,B as P,b as s,W as Qe,ag as be,h as ue,a$ as Be,aq as Je,am as W,aI as M,a9 as y,e as Ee,I as Ve,a1 as He,an as Oe,ao as I,a3 as Ke,i as Ge,a4 as qe,a5 as je,a6 as q,a7 as i,a8 as Ue,aS as Ye,aR as Xe,aE as Ze,r as ve,as as _,f as ee,g as _e,at as et}from"./mui-CyPBS3X1.js";import"./axios-DcNlVx-A.js";import"./pdf-Crbg--cW.js";const ct=()=>{var ie,se,re,oe;const{mode:$}=Re(),Se=Me(),[U,te]=N.useState(!1),[T,We]=N.useState({summary:{},parties:[]}),[J,$e]=N.useState(""),[k,De]=N.useState(0),ne=async()=>{te(!0);try{const t=await Ie.getPartyWiseReport();We(t||{summary:{},parties:[]})}catch(t){console.error("Error fetching party-wise report:",t),me.error("पार्टी रिपोर्ट लोड करने में समस्या आई")}finally{te(!1)}};N.useEffect(()=>{ne()},[]);const D=N.useMemo(()=>(T.parties||[]).filter(n=>{var r,x,o,h,l,d,m,b,u,c,f,g,L,j,F,C,Q,K,A,G;if(J.trim()){const v=J.trim().toLowerCase();if(!((r=n.partyName)!=null&&r.toLowerCase().includes(v)))return!1}if(k===1)return(((x=n.payment)==null?void 0:x.lena)||0)>0||(((o=n.payment)==null?void 0:o.dena)||0)>0;if(k===2)return Math.abs(((l=(h=n.fine)==null?void 0:h.kachi)==null?void 0:l.netFine)||0)>.001||Math.abs(((m=(d=n.fine)==null?void 0:d.chorsa999)==null?void 0:m.netFine)||0)>.001||Math.abs(((u=(b=n.fine)==null?void 0:b.bank9999)==null?void 0:u.netFine)||0)>.001;if(k===3){const v=((c=n.payment)==null?void 0:c.status)==="lena",B=((g=(f=n.fine)==null?void 0:f.kachi)==null?void 0:g.status)==="leni",S=((j=(L=n.fine)==null?void 0:L.chorsa999)==null?void 0:j.status)==="leni";return v||B||S}if(k===4){const v=((F=n.payment)==null?void 0:F.status)==="dena",B=((Q=(C=n.fine)==null?void 0:C.kachi)==null?void 0:Q.status)==="deni",S=((A=(K=n.fine)==null?void 0:K.chorsa999)==null?void 0:A.status)==="deni";return v||B||S}return k===5?(G=n.pendingDelivery)==null?void 0:G.hasPending:!0}),[T.parties,J,k]),a=N.useMemo(()=>D.reduce((t,n)=>{var x,o,h,l,d,m,b,u,c,f;t.lena+=((x=n.payment)==null?void 0:x.lena)||0,t.dena+=((o=n.payment)==null?void 0:o.dena)||0,t.kachiJama+=((l=(h=n.fine)==null?void 0:h.kachi)==null?void 0:l.jamaFine)||0,t.kachiLeni+=((m=(d=n.fine)==null?void 0:d.kachi)==null?void 0:m.leniFine)||0,t.chorsaJama+=((u=(b=n.fine)==null?void 0:b.chorsa999)==null?void 0:u.jamaFine)||0,t.chorsaLeni+=((f=(c=n.fine)==null?void 0:c.chorsa999)==null?void 0:f.leniFine)||0;const r=n.pendingDelivery||{};return t.purchasePendingQty+=r.purchaseQty||0,t.purchasePendingVal+=(r.purchaseQty||0)*(r.purchaseAvgRate||0),t.salesPendingQty+=r.salesQty||0,t.salesPendingVal+=(r.salesQty||0)*(r.salesAvgRate||0),r.hasPending&&(t.pendingPartiesCount+=1),t},{lena:0,dena:0,kachiJama:0,kachiLeni:0,chorsaJama:0,chorsaLeni:0,purchasePendingQty:0,purchasePendingVal:0,salesPendingQty:0,salesPendingVal:0,pendingPartiesCount:0}),[D]),Pe=t=>{Se(`/party-ledger?partyId=${t}`)},ke=async t=>{var o,h;const n=((o=t.payment)==null?void 0:o.status)||"clear",r=((h=t.payment)==null?void 0:h.netAmount)||0,x=n==="lena"?"पार्टी देगी":n==="dena"?"पार्टी को देना":"हिसाब चुकता";await we({partyId:t.partyId,phone:t.contactNo,partyName:t.partyName,amount:r,transactionType:x})},Le=async t=>{var n;if(!((n=t.pendingDelivery)!=null&&n.hasPending)){me.info(`${t.partyName} की कोई बाकी डिलीवरी नहीं है।`);return}await Te({partyId:t.partyId,phone:t.contactNo,partyName:t.partyName,pendingDelivery:t.pendingDelivery})},Fe=()=>{const t=new Date().toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}),n=D.map((g,L)=>{var le,ce,de,xe,ge,he,fe,pe;const j=((le=g.payment)==null?void 0:le.lena)||0,F=((ce=g.payment)==null?void 0:ce.dena)||0,C=((de=g.payment)==null?void 0:de.status)||"clear",Q=((xe=g.payment)==null?void 0:xe.netAmount)||0,K=C==="lena"?`₹${Math.round(Q).toLocaleString("en-IN")} (लेना)`:C==="dena"?`₹${Math.round(Q).toLocaleString("en-IN")} (देना)`:"₹0 (Clear)",A=((he=(ge=g.fine)==null?void 0:ge.kachi)==null?void 0:he.netFine)||0,G=A>0?`${Math.abs(A).toFixed(3)}g देनी`:A<0?`${Math.abs(A).toFixed(3)}g लेनी`:"-",v=((pe=(fe=g.fine)==null?void 0:fe.chorsa999)==null?void 0:pe.netFine)||0,B=v>0?`${Math.abs(v).toFixed(3)}g देनी`:v<0?`${Math.abs(v).toFixed(3)}g लेनी`:"-",S=g.pendingDelivery,ze=S&&S.hasPending?`${S.absNetQty.toFixed(2)}g ${S.deliveryStatus==="leni"?"लेनी":"देनी"}${S.netAvgRate>0?` @ ₹${S.netAvgRate}`:""}`:"-";return`
        <tr>
          <td style="text-align: center;">${L+1}</td>
          <td style="font-weight: bold;">${g.partyName||"-"}</td>
          <td style="text-align: right; color: ${j>0?"#047857":"#999"}; font-weight: ${j>0?"bold":"normal"};">
            ${j>0?`₹${j.toLocaleString("en-IN")}`:"-"}
          </td>
          <td style="text-align: right; color: ${F>0?"#b91c1c":"#999"}; font-weight: ${F>0?"bold":"normal"};">
            ${F>0?`₹${F.toLocaleString("en-IN")}`:"-"}
          </td>
          <td style="text-align: right; font-weight: bold;">${K}</td>
          <td style="text-align: right;">${G}</td>
          <td style="text-align: right;">${B}</td>
          <td style="text-align: center;">${ze}</td>
        </tr>
      `}).join(""),r=a.lena-a.dena,x=r>0?`₹${Math.round(r).toLocaleString("en-IN")} (कुल लेना)`:r<0?`₹${Math.round(Math.abs(r)).toLocaleString("en-IN")} (कुल देना)`:"₹0 (Clear)",o=a.kachiJama-a.kachiLeni,h=o>0?`${Math.abs(o).toFixed(3)}g देनी`:o<0?`${Math.abs(o).toFixed(3)}g लेनी`:"0.000g",l=a.chorsaJama-a.chorsaLeni,d=l>0?`${Math.abs(l).toFixed(3)}g देनी`:l<0?`${Math.abs(l).toFixed(3)}g लेनी`:"0.000g",m=a.purchasePendingQty-a.salesPendingQty,b=a.purchasePendingQty>0||a.salesPendingQty>0?`${Math.abs(m).toFixed(2)}g ${m>=0?"लेनी":"देनी"}`:"-",u=`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Party Wise Master Report</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
            color: #111;
            margin: 0;
            padding: 0;
            font-size: 11px;
          }
          .header-box {
            text-align: center;
            border-bottom: 2px solid #222;
            padding-bottom: 8px;
            margin-bottom: 12px;
          }
          .title {
            font-size: 18px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin: 0;
          }
          .subtitle {
            font-size: 12px;
            font-weight: 600;
            color: #444;
            margin-top: 3px;
          }
          .meta {
            display: flex;
            justify-content: space-between;
            font-size: 10px;
            color: #666;
            margin-top: 6px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11px;
            page-break-inside: auto;
          }
          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }
          th {
            background-color: #f1f5f9;
            color: #1e293b;
            font-weight: 700;
            border: 1px solid #cbd5e1;
            padding: 6px 8px;
            text-transform: uppercase;
            font-size: 10px;
          }
          td {
            border: 1px solid #e2e8f0;
            padding: 5px 8px;
            vertical-align: middle;
          }
          tfoot tr td {
            background-color: #f8fafc;
            border-top: 2px solid #334155;
            font-weight: 800;
            padding: 7px 8px;
          }
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        <div class="header-box">
          <div class="title">BR JEWELLERS</div>
          <div class="subtitle">पार्टी वार संपूर्ण हिसाब रिपोर्ट (Ledger Payment & Fine Balance)</div>
          <div class="meta">
            <span>कुल पार्टियां: <strong>${D.length}</strong></span>
            <span>तारीख: <strong>${t}</strong></span>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 35px; text-align: center;">क्र.</th>
              <th style="text-align: left;">पार्टी का नाम</th>
              <th style="text-align: right; width: 90px;">पेमेंट लेना (₹)</th>
              <th style="text-align: right; width: 90px;">पेमेंट देना (₹)</th>
              <th style="text-align: right; width: 100px;">नेट पेमेंट (₹)</th>
              <th style="text-align: right; width: 95px;">काची फाइन</th>
              <th style="text-align: right; width: 95px;">चोरसा 999 फाइन</th>
              <th style="text-align: center; width: 110px;">बाकी डिलीवरी</th>
            </tr>
          </thead>
          <tbody>
            ${n}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="text-align: center;">कुल योग (GRAND TOTAL)</td>
              <td style="text-align: right; color: #047857;">₹${Math.round(a.lena).toLocaleString("en-IN")}</td>
              <td style="text-align: right; color: #b91c1c;">₹${Math.round(a.dena).toLocaleString("en-IN")}</td>
              <td style="text-align: right;">${x}</td>
              <td style="text-align: right;">${h}</td>
              <td style="text-align: right;">${d}</td>
              <td style="text-align: center;">${b}</td>
            </tr>
          </tfoot>
        </table>

        <div style="margin-top: 20px; text-align: right; font-size: 10px; color: #888;">
          Printed automatically from BR Bullion System
        </div>
      </body>
      </html>
    `,c=document.createElement("iframe");c.style.position="fixed",c.style.top="-9999px",c.style.left="-9999px",document.body.appendChild(c);const f=c.contentDocument||c.contentWindow.document;f.open(),f.write(u),f.close(),c.contentWindow.focus(),c.contentWindow.print(),setTimeout(()=>{document.body.removeChild(c)},1500)},p=a.lena-a.dena,w=p>0,R=p<0,Y=a.kachiJama-a.kachiLeni,X=a.chorsaJama-a.chorsaLeni,E=a.purchasePendingQty||0,Ae=E>0?Math.round(a.purchasePendingVal/E):0,V=a.salesPendingQty||0,Ne=V>0?Math.round(a.salesPendingVal/V):0,z=E-V,H=z>0,O=z<0,ae=H?Ae:O?Ne:0;return e.jsxs(Ce,{maxWidth:"xl",sx:{py:{xs:2,md:3},px:{xs:1,sm:2,md:3}},children:[e.jsxs(Z,{elevation:2,sx:{p:{xs:2,sm:2.5},mb:3,borderRadius:2,display:"flex",flexDirection:{xs:"column",sm:"row"},justifyContent:"space-between",alignItems:{xs:"flex-start",sm:"center"},gap:2,background:$==="dark"?"rgba(255, 255, 255, 0.03)":"#fff"},children:[e.jsxs(P,{children:[e.jsxs(s,{variant:"h5",sx:{fontWeight:800,color:"#6366f1",display:"flex",alignItems:"center",gap:1},children:[e.jsx(Qe,{})," पार्टी वार संपूर्ण रिपोर्ट (Party-Wise Master Report)"]}),e.jsx(s,{variant:"body2",sx:{color:"text.secondary",mt:.5},children:"लेजर अनुसार पार्टी से कितना पेमेंट लेना/देना है और काची/चोरसा फाइन का हिसाब – सब एक जगह"})]}),e.jsxs(be,{direction:"row",spacing:1.5,children:[e.jsx(ue,{variant:"outlined",startIcon:e.jsx(Be,{}),onClick:ne,disabled:U,sx:{borderRadius:2,textTransform:"none",fontWeight:600},children:"Refresh"}),e.jsx(ue,{variant:"contained",startIcon:e.jsx(Je,{}),onClick:Fe,disabled:U||D.length===0,sx:{background:ye.primary,borderRadius:2,textTransform:"none",fontWeight:700,boxShadow:"0 4px 12px rgba(99, 102, 241, 0.3)"},children:"प्रिंट रिपोर्ट (Print All)"})]})]}),e.jsxs(W,{container:!0,spacing:2,sx:{mb:3},children:[e.jsx(W,{item:!0,xs:12,sm:6,md:2,children:e.jsxs(M,{elevation:2,sx:{p:2,borderRadius:2,borderLeft:"5px solid #10b981",background:$==="dark"?"rgba(16, 185, 129, 0.08)":"linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)"},children:[e.jsx(s,{variant:"caption",sx:{color:"#047857",fontWeight:700,textTransform:"uppercase"},children:"कुल लेना पेमेंट (Lena Hai)"}),e.jsxs(s,{variant:"h5",sx:{fontWeight:800,color:"#065f46",mt:.5},children:["₹",Math.round(a.lena).toLocaleString("en-IN")]}),e.jsx(s,{variant:"caption",sx:{color:"text.secondary",mt:.5,display:"block"},children:"पार्टियों से आना बाकी"})]})}),e.jsx(W,{item:!0,xs:12,sm:6,md:2,children:e.jsxs(M,{elevation:2,sx:{p:2,borderRadius:2,borderLeft:"5px solid #ef4444",background:$==="dark"?"rgba(239, 68, 68, 0.08)":"linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)"},children:[e.jsx(s,{variant:"caption",sx:{color:"#b91c1c",fontWeight:700,textTransform:"uppercase"},children:"कुल देना पेमेंट (Dena Hai)"}),e.jsxs(s,{variant:"h5",sx:{fontWeight:800,color:"#991b1b",mt:.5},children:["₹",Math.round(a.dena).toLocaleString("en-IN")]}),e.jsx(s,{variant:"caption",sx:{color:"text.secondary",mt:.5,display:"block"},children:"पार्टियों को देना बाकी"})]})}),e.jsx(W,{item:!0,xs:12,sm:6,md:2,children:e.jsxs(M,{elevation:2,sx:{p:2,borderRadius:2,borderLeft:w?"5px solid #10b981":R?"5px solid #f97316":"5px solid #64748b",background:$==="dark"?"rgba(99, 102, 241, 0.08)":"#f8fafc"},children:[e.jsx(s,{variant:"caption",sx:{color:"text.secondary",fontWeight:700,textTransform:"uppercase"},children:"नेट पेमेंट स्थिति (Net Position)"}),e.jsxs(s,{variant:"h5",sx:{fontWeight:800,color:w?"#047857":R?"#c2410c":"#475569",mt:.5},children:["₹",Math.round(Math.abs(p)).toLocaleString("en-IN")]}),e.jsx(y,{size:"small",label:w?"कुल लेना है":R?"कुल देना है":"Clear (NIL)",sx:{mt:.5,fontWeight:700,height:20,fontSize:"0.72rem",bgcolor:w?"rgba(16, 185, 129, 0.15)":R?"rgba(249, 115, 22, 0.15)":"#e2e8f0",color:w?"#047857":R?"#c2410c":"#475569"}})]})}),e.jsx(W,{item:!0,xs:12,sm:6,md:2,children:e.jsxs(M,{elevation:2,sx:{p:2,borderRadius:2,borderLeft:"5px solid #eab308",background:$==="dark"?"rgba(234, 179, 8, 0.08)":"linear-gradient(135deg, #fefce8 0%, #fef9c3 100%)"},children:[e.jsx(s,{variant:"caption",sx:{color:"#854d0e",fontWeight:700,textTransform:"uppercase"},children:"काची फाइन (Kachi Fine)"}),e.jsxs(s,{variant:"h5",sx:{fontWeight:800,color:"#713f12",mt:.5},children:[Math.abs(Y).toFixed(3)," ",e.jsx("span",{style:{fontSize:"0.85rem"},children:"g"})]}),e.jsxs(s,{variant:"caption",sx:{color:"text.secondary",display:"block",mt:.5},children:["लेनी: ",a.kachiLeni.toFixed(3),"g | देनी: ",a.kachiJama.toFixed(3),"g"]})]})}),e.jsx(W,{item:!0,xs:12,sm:6,md:2,children:e.jsxs(M,{elevation:2,sx:{p:2,borderRadius:2,borderLeft:"5px solid #8b5cf6",background:$==="dark"?"rgba(139, 92, 246, 0.08)":"linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)"},children:[e.jsx(s,{variant:"caption",sx:{color:"#6d28d9",fontWeight:700,textTransform:"uppercase"},children:"चोरसा 999 फाइन (Chorsa)"}),e.jsxs(s,{variant:"h5",sx:{fontWeight:800,color:"#5b21b6",mt:.5},children:[Math.abs(X).toFixed(3)," ",e.jsx("span",{style:{fontSize:"0.85rem"},children:"g"})]}),e.jsxs(s,{variant:"caption",sx:{color:"text.secondary",display:"block",mt:.5},children:["लेनी: ",a.chorsaLeni.toFixed(3),"g | देनी: ",a.chorsaJama.toFixed(3),"g"]})]})}),e.jsx(W,{item:!0,xs:12,sm:6,md:2,children:e.jsxs(M,{elevation:2,sx:{p:2,borderRadius:2,borderLeft:"5px solid #2563eb",background:$==="dark"?"rgba(37, 99, 235, 0.08)":"linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)"},children:[e.jsx(s,{variant:"caption",sx:{color:"#1d4ed8",fontWeight:700,textTransform:"uppercase"},children:"बाकी डिलीवरी (Delivery)"}),e.jsxs(s,{variant:"h5",sx:{fontWeight:800,color:"#1e40af",mt:.5},children:[Math.abs(z).toFixed(2)," ",e.jsx("span",{style:{fontSize:"0.85rem"},children:"g"})]}),e.jsxs(P,{sx:{mt:.5},children:[e.jsx(y,{size:"small",label:H?`लेनी @ ₹${ae}`:O?`देनी @ ₹${ae}`:"Clear",sx:{fontWeight:700,height:20,fontSize:"0.7rem",bgcolor:H?"rgba(16, 185, 129, 0.15)":O?"rgba(239, 68, 68, 0.15)":"#e2e8f0",color:H?"#047857":O?"#b91c1c":"#475569"}}),e.jsxs(s,{variant:"caption",sx:{color:"text.secondary",fontSize:"0.67rem",display:"block",mt:.3},children:["L: ",E.toFixed(1),"g | D: ",V.toFixed(1),"g"]})]})]})})]}),e.jsx(Z,{elevation:1,sx:{p:2,mb:2,borderRadius:2},children:e.jsxs(W,{container:!0,spacing:2,alignItems:"center",children:[e.jsx(W,{item:!0,xs:12,md:4,children:e.jsx(Ee,{fullWidth:!0,size:"small",placeholder:"पार्टी के नाम से खोजें (Search Party)...",value:J,onChange:t=>$e(t.target.value),InputProps:{startAdornment:e.jsx(Ve,{position:"start",children:e.jsx(He,{color:"action"})})}})}),e.jsx(W,{item:!0,xs:12,md:8,children:e.jsxs(Oe,{value:k,onChange:(t,n)=>De(n),variant:"scrollable",scrollButtons:"auto",sx:{minHeight:40},children:[e.jsx(I,{label:`सभी पार्टियां (${((ie=T.parties)==null?void 0:ie.length)||0})`,sx:{textTransform:"none",fontWeight:600,py:1}}),e.jsx(I,{label:"पेमेंट बाकी (Payment Pending)",sx:{textTransform:"none",fontWeight:600,py:1}}),e.jsx(I,{label:"फाइन बाकी (Fine Pending)",sx:{textTransform:"none",fontWeight:600,py:1}}),e.jsx(I,{label:"सिर्फ लेना (Only Lena)",sx:{textTransform:"none",fontWeight:600,py:1,color:"#047857"}}),e.jsx(I,{label:"सिर्फ देना (Only Dena)",sx:{textTransform:"none",fontWeight:600,py:1,color:"#b91c1c"}}),e.jsx(I,{label:`बाकी डिलीवरी (${((re=(se=T.summary)==null?void 0:se.pendingDelivery)==null?void 0:re.totalPartiesWithPending)??((oe=T.parties)==null?void 0:oe.filter(t=>{var n;return(n=t.pendingDelivery)==null?void 0:n.hasPending}).length)??0})`,sx:{textTransform:"none",fontWeight:600,py:1,color:"#2563eb"}})]})})]})}),e.jsx(Ke,{component:Z,elevation:3,sx:{borderRadius:2,overflow:"hidden"},children:U?e.jsxs(P,{sx:{p:6,textAlign:"center"},children:[e.jsx(Ge,{}),e.jsx(s,{variant:"body2",sx:{mt:2,color:"text.secondary"},children:"पार्टी रिपोर्ट लोड हो रही है..."})]}):e.jsxs(qe,{size:"medium",children:[e.jsx(je,{children:e.jsxs(q,{sx:{background:ye.primary},children:[e.jsx(i,{sx:{color:"#fff",fontWeight:700,width:45,textAlign:"center"},children:"#"}),e.jsx(i,{sx:{color:"#fff",fontWeight:700},children:"पार्टी का नाम (Party Name)"}),e.jsx(i,{sx:{color:"#fff",fontWeight:700,textAlign:"right"},children:"पेमेंट लेना (₹ - Lena)"}),e.jsx(i,{sx:{color:"#fff",fontWeight:700,textAlign:"right"},children:"पेमेंट देना (₹ - Dena)"}),e.jsx(i,{sx:{color:"#fff",fontWeight:700,textAlign:"center"},children:"नेट पेमेंट स्थिति (Status)"}),e.jsx(i,{sx:{color:"#fff",fontWeight:700,textAlign:"right"},children:"काची फाइन (g)"}),e.jsx(i,{sx:{color:"#fff",fontWeight:700,textAlign:"right"},children:"चोरसा 999 फाइन (g)"}),e.jsx(i,{sx:{color:"#fff",fontWeight:700,textAlign:"center"},children:"बाकी डिलीवरी (Pending Sauda)"}),e.jsx(i,{sx:{color:"#fff",fontWeight:700,textAlign:"center",width:130},children:"एक्शन"})]})}),e.jsx(Ue,{children:D.length===0?e.jsx(q,{children:e.jsx(i,{colSpan:9,sx:{textAlign:"center",py:5,color:"text.secondary"},children:"कोई रिकॉर्ड नहीं मिला"})}):D.map((t,n)=>{var m,b,u,c,f,g,L,j;const r=((m=t.payment)==null?void 0:m.lena)||0,x=((b=t.payment)==null?void 0:b.dena)||0,o=((u=t.payment)==null?void 0:u.status)||"clear",h=((c=t.payment)==null?void 0:c.netAmount)||0,l=(f=t.fine)==null?void 0:f.kachi,d=(g=t.fine)==null?void 0:g.chorsa999;return e.jsxs(q,{hover:!0,sx:{"&:nth-of-type(even)":{bgcolor:$==="dark"?"rgba(255, 255, 255, 0.02)":"rgba(0, 0, 0, 0.015)"}},children:[e.jsx(i,{sx:{textAlign:"center",fontWeight:600,color:"text.secondary"},children:n+1}),e.jsx(i,{sx:{fontWeight:700,fontSize:"0.95rem"},children:e.jsxs(P,{sx:{display:"flex",alignItems:"center",gap:1},children:[e.jsx("span",{children:t.partyName}),o==="lena"&&e.jsx(y,{label:"लेना",size:"small",sx:{height:18,fontSize:"0.65rem",bgcolor:"rgba(16, 185, 129, 0.15)",color:"#047857",fontWeight:700}}),o==="dena"&&e.jsx(y,{label:"देना",size:"small",sx:{height:18,fontSize:"0.65rem",bgcolor:"rgba(239, 68, 68, 0.15)",color:"#b91c1c",fontWeight:700}})]})}),e.jsx(i,{sx:{textAlign:"right",fontWeight:r>0?700:500,color:r>0?"#047857":"text.disabled",fontSize:"0.95rem"},children:r>0?`₹${r.toLocaleString("en-IN")}`:"-"}),e.jsx(i,{sx:{textAlign:"right",fontWeight:x>0?700:500,color:x>0?"#b91c1c":"text.disabled",fontSize:"0.95rem"},children:x>0?`₹${x.toLocaleString("en-IN")}`:"-"}),e.jsx(i,{sx:{textAlign:"center"},children:o==="lena"?e.jsx(y,{icon:e.jsx(Ye,{sx:{fontSize:"14px !important"}}),label:`₹${Math.round(h).toLocaleString("en-IN")} लेना`,size:"small",sx:{fontWeight:700,bgcolor:"rgba(16, 185, 129, 0.15)",color:"#047857"}}):o==="dena"?e.jsx(y,{icon:e.jsx(Xe,{sx:{fontSize:"14px !important"}}),label:`₹${Math.round(h).toLocaleString("en-IN")} देना`,size:"small",sx:{fontWeight:700,bgcolor:"rgba(239, 68, 68, 0.15)",color:"#b91c1c"}}):e.jsx(y,{icon:e.jsx(Ze,{sx:{fontSize:"14px !important"}}),label:"NIL",size:"small",sx:{fontWeight:600,bgcolor:"#f1f5f9",color:"#64748b"}})}),e.jsx(i,{sx:{textAlign:"right"},children:Math.abs((l==null?void 0:l.netFine)||0)>.001?e.jsxs(P,{children:[e.jsx(y,{size:"small",label:`${Math.abs(l.netFine).toFixed(3)}g ${l.status==="deni"?"देनी":"लेनी"}`,sx:{fontWeight:700,fontSize:"0.75rem",bgcolor:l.status==="deni"?"rgba(234, 179, 8, 0.2)":"rgba(239, 68, 68, 0.15)",color:l.status==="deni"?"#854d0e":"#b91c1c"}}),e.jsxs(s,{variant:"caption",sx:{display:"block",color:"text.secondary",fontSize:"0.7rem",mt:.2},children:["L: ",l.leniFine.toFixed(3),"g | D: ",l.jamaFine.toFixed(3),"g"]})]}):e.jsx("span",{style:{color:"#94a3b8"},children:"-"})}),e.jsx(i,{sx:{textAlign:"right"},children:Math.abs((d==null?void 0:d.netFine)||0)>.001?e.jsxs(P,{children:[e.jsx(y,{size:"small",label:`${Math.abs(d.netFine).toFixed(3)}g ${d.status==="deni"?"देनी":"लेनी"}`,sx:{fontWeight:700,fontSize:"0.75rem",bgcolor:d.status==="deni"?"rgba(139, 92, 246, 0.2)":"rgba(239, 68, 68, 0.15)",color:d.status==="deni"?"#6d28d9":"#b91c1c"}}),e.jsxs(s,{variant:"caption",sx:{display:"block",color:"text.secondary",fontSize:"0.7rem",mt:.2},children:["L: ",d.leniFine.toFixed(3),"g | D: ",d.jamaFine.toFixed(3),"g"]})]}):e.jsx("span",{style:{color:"#94a3b8"},children:"-"})}),e.jsx(i,{sx:{textAlign:"center"},children:(L=t.pendingDelivery)!=null&&L.hasPending?e.jsxs(P,{sx:{display:"flex",flexDirection:"column",alignItems:"center",gap:.3},children:[e.jsx(y,{icon:e.jsx(ve,{sx:{fontSize:"13px !important"}}),size:"small",label:`${t.pendingDelivery.absNetQty.toFixed(2)}g ${t.pendingDelivery.deliveryStatus==="leni"?"लेनी":"देनी"}${t.pendingDelivery.netAvgRate>0?` @ ₹${t.pendingDelivery.netAvgRate}`:""}`,sx:{fontWeight:700,fontSize:"0.73rem",bgcolor:t.pendingDelivery.deliveryStatus==="leni"?"rgba(16, 185, 129, 0.15)":"rgba(239, 68, 68, 0.15)",color:t.pendingDelivery.deliveryStatus==="leni"?"#047857":"#b91c1c"}}),(t.pendingDelivery.purchaseQty>0||t.pendingDelivery.salesQty>0)&&e.jsxs(s,{variant:"caption",sx:{display:"block",color:"text.secondary",fontSize:"0.68rem",lineHeight:1.1},children:[t.pendingDelivery.purchaseQty>0&&`खरीद: ${t.pendingDelivery.purchaseQty.toFixed(1)}g @ ₹${t.pendingDelivery.purchaseAvgRate}`,t.pendingDelivery.purchaseQty>0&&t.pendingDelivery.salesQty>0&&" | ",t.pendingDelivery.salesQty>0&&`बिक्री: ${t.pendingDelivery.salesQty.toFixed(1)}g @ ₹${t.pendingDelivery.salesAvgRate}`]})]}):e.jsx("span",{style:{color:"#94a3b8"},children:"-"})}),e.jsx(i,{sx:{textAlign:"center"},children:e.jsxs(be,{direction:"row",spacing:.8,justifyContent:"center",alignItems:"center",children:[e.jsx(_,{title:"पार्टी लेजर देखें (Open Party Ledger)",children:e.jsx(ee,{size:"small",color:"primary",onClick:()=>Pe(t.partyId),sx:{bgcolor:"rgba(99, 102, 241, 0.08)","&:hover":{bgcolor:"rgba(99, 102, 241, 0.2)"}},children:e.jsx(_e,{fontSize:"small"})})}),((j=t.pendingDelivery)==null?void 0:j.hasPending)&&e.jsx(_,{title:`बाकी डिलीवरी WhatsApp पर भेजें (${t.pendingDelivery.absNetQty.toFixed(2)}g ${t.pendingDelivery.deliveryStatus==="leni"?"लेनी":"देनी"})`,children:e.jsx(ee,{size:"small",onClick:()=>Le(t),sx:{bgcolor:"rgba(37, 99, 235, 0.1)",color:"#2563eb","&:hover":{bgcolor:"#2563eb",color:"#fff"}},children:e.jsx(ve,{fontSize:"small"})})}),e.jsx(_,{title:`WhatsApp Payment Reminder भेजें (${o==="lena"?"पार्टी देगी":o==="dena"?"पार्टी को देना":"हिसाब चुकता"})`,children:e.jsx(ee,{size:"small",onClick:()=>ke(t),sx:{bgcolor:"rgba(37, 211, 102, 0.1)",color:"#25D366","&:hover":{bgcolor:"#25D366",color:"#fff"}},children:e.jsx(et,{fontSize:"small"})})})]})})]},t.partyId)})}),D.length>0&&e.jsx(je,{children:e.jsxs(q,{sx:{bgcolor:$==="dark"?"rgba(255, 255, 255, 0.05)":"#f8fafc"},children:[e.jsx(i,{colSpan:2,sx:{fontWeight:800,fontSize:"0.95rem",textAlign:"center"},children:"कुल योग (GRAND TOTAL)"}),e.jsxs(i,{sx:{textAlign:"right",fontWeight:800,color:"#047857",fontSize:"0.95rem"},children:["₹",Math.round(a.lena).toLocaleString("en-IN")]}),e.jsxs(i,{sx:{textAlign:"right",fontWeight:800,color:"#b91c1c",fontSize:"0.95rem"},children:["₹",Math.round(a.dena).toLocaleString("en-IN")]}),e.jsx(i,{sx:{textAlign:"center"},children:e.jsx(y,{label:p>0?`₹${Math.round(p).toLocaleString("en-IN")} कुल लेना`:p<0?`₹${Math.round(Math.abs(p)).toLocaleString("en-IN")} कुल देना`:"Clear",sx:{fontWeight:800,bgcolor:p>0?"#dcfce7":p<0?"#fee2e2":"#e2e8f0",color:p>0?"#047857":p<0?"#b91c1c":"#475569"}})}),e.jsxs(i,{sx:{textAlign:"right",fontWeight:800,color:"#854d0e",fontSize:"0.95rem"},children:[Math.abs(Y).toFixed(3),"g ",Y>=0?"देनी":"लेनी"]}),e.jsxs(i,{sx:{textAlign:"right",fontWeight:800,color:"#6d28d9",fontSize:"0.95rem"},children:[Math.abs(X).toFixed(3),"g ",X>=0?"देनी":"लेनी"]}),e.jsx(i,{sx:{textAlign:"center"},children:a.purchasePendingQty>0||a.salesPendingQty>0?e.jsxs(P,{children:[e.jsxs(s,{variant:"body2",sx:{fontWeight:800,fontSize:"0.82rem",color:z>=0?"#047857":"#b91c1c"},children:["Net: ",Math.abs(z).toFixed(2),"g ",z>=0?"लेनी":"देनी"]}),e.jsxs(s,{variant:"caption",sx:{display:"block",color:"text.secondary",fontSize:"0.68rem"},children:["L: ",a.purchasePendingQty.toFixed(1),"g | D: ",a.salesPendingQty.toFixed(1),"g"]})]}):e.jsx("span",{style:{color:"#94a3b8"},children:"-"})}),e.jsx(i,{})]})})]})})]})};export{ct as default};
