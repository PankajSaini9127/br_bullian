import{r as c,B as t}from"./vendor-UKnYS2Ok.js";import{y as h}from"./toastify-CS0d0PNp.js";import{p as Q}from"./partyService-9Z5tzJyD.js";import{a as X}from"./axios-DcNlVx-A.js";import{a as Y,g as i}from"./index-CBpwSgxP.js";import{a as Z,B as u,b as _,ag as m,h as b,aI as V,aJ as ee,a2 as te,a3 as ae,P as re,a4 as se,a5 as oe,a6 as w,a7 as n,a8 as ne,a9 as ie,f as k,aa as de,aq as le,ab as ce,ad as he,ae as xe,af as pe,ar as ue,e as y,al as ge,aF as fe}from"./mui-CyPBS3X1.js";import"./pdf-Crbg--cW.js";const me="http://localhost:8080/api",p=X.create({baseURL:me});p.interceptors.request.use(r=>{const x=localStorage.getItem("token");return x&&(r.headers.Authorization=`Bearer ${x}`),r.headers["Content-Type"]="application/json",r},r=>Promise.reject(r));Y(p);const N={createNote:r=>p.post("/notes",r),getNotes:(r={})=>p.get("/notes",{params:r}),getNoteById:r=>p.get(`/notes/${r}`),updateNote:(r,x)=>p.put(`/notes/${r}`,x),deleteNote:r=>p.delete(`/notes/${r}`)},Ce=()=>{const[r,x]=c.useState("credit"),[T,W]=c.useState([]),[B,I]=c.useState(!1),[g,S]=c.useState(null),[F,z]=c.useState([]),[O,v]=c.useState(!1),[E,P]=c.useState(!1),[o,f]=c.useState({partyName:"",partyId:"",noteDate:new Date().toISOString().split("T")[0],amount:"",fine:"",reason:""});c.useEffect(()=>{H()},[]),c.useEffect(()=>{C()},[r]);const H=async()=>{try{v(!0);const e=await Q.getParties(),a=(e==null?void 0:e.data)||e;z((a==null?void 0:a.parties)||[])}catch(e){console.error("Error fetching parties:",e),h.error("Failed to fetch parties")}finally{v(!1)}},C=async()=>{var e;try{v(!0);const a=await N.getNotes({noteType:r}),s=(a==null?void 0:a.data)||a,d=((e=s==null?void 0:s.data)==null?void 0:e.notes)||(s==null?void 0:s.notes)||(s==null?void 0:s.data)||s;W(Array.isArray(d)?d:[])}catch(a){console.error("Error fetching notes:",a),h.error("Failed to fetch notes"),W([])}finally{v(!1)}},j=e=>{const{name:a,value:s}=e.target;f({...o,[a]:s})},q=()=>{I(!0),S(null),f({partyName:"",partyId:"",noteDate:new Date().toISOString().split("T")[0],amount:"",fine:"",reason:""})},G=e=>{S(e);const a=e.partyId||e.party;f({partyName:(a==null?void 0:a.partyName)||e.partyName||"",partyId:(a==null?void 0:a._id)||e.partyId||"",noteDate:e.date?e.date.split("T")[0]:e.noteDate||new Date().toISOString().split("T")[0],amount:e.amount!==void 0?String(e.amount):"",fine:e.fine!==void 0?String(e.fine):"",reason:e.reason||""}),I(!0)},M=(e,a)=>{f({...o,partyName:(a==null?void 0:a.partyName)||"",partyId:(a==null?void 0:a._id)||""})},D=()=>{I(!1),S(null),f({partyName:"",partyId:"",noteDate:new Date().toISOString().split("T")[0],amount:"",fine:"",reason:""})},U=async()=>{var a,s;if(!o.partyId){h.error("Please select a party");return}if(!o.amount&&!o.fine){h.error("Please fill either Amount or Fine");return}const e={noteType:r,date:o.noteDate,partyId:o.partyId,reason:o.reason,amount:o.amount?parseFloat(o.amount):0,fine:o.fine?parseFloat(o.fine):0};try{P(!0),g?(await N.updateNote(g._id||g.id,e),h.success("Note updated successfully")):(await N.createNote(e),h.success("Note added successfully")),D(),C()}catch(d){console.error("Error saving note:",d),h.error(((s=(a=d==null?void 0:d.response)==null?void 0:a.data)==null?void 0:s.message)||"Failed to save note")}finally{P(!1)}},J=async e=>{if(window.confirm("Are you sure you want to delete this note?"))try{await N.deleteNote(e),h.success("Note deleted successfully"),C()}catch(a){console.error("Error deleting note:",a),h.error("Failed to delete note")}},K=e=>{var A,R;const a=r==="credit",s=e.revertedSaudas&&e.revertedSaudas.length>0?e.revertedSaudas.map(L=>`${L.saudaNo||"Sauda"} (${L.fine}g)`).join(", "):"";let d=`
      <html>
        <head>
          <title>${a?"Credit":"Debit"} Note - ${e.noteNo||"-"}</title>
          <style>
            body { font-family: Arial, sans-serif; font-size: 12px; padding: 20px; color: #111; }
            .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
            .header h1 { margin: 0 0 5px 0; font-size: 20px; letter-spacing: 1px; }
            .header h2 { margin: 0; font-size: 14px; color: ${a?"#047857":"#b91c1c"}; }
            .info-table { width: 100%; margin-bottom: 20px; }
            .info-table td { padding: 4px 0; vertical-align: top; }
            .info-table td.label { width: 120px; font-weight: bold; color: #555; }
            table.data-table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            table.data-table th, table.data-table td { border: 1px solid #ccc; padding: 8px 10px; text-align: left; }
            table.data-table th { background: #f3f4f6; font-weight: bold; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .footer { margin-top: 30px; display: flex; justify-content: space-between; align-items: flex-end; }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>BR JEWELLERS</h1>
            <h2>${a?"CREDIT NOTE":"DEBIT NOTE"}</h2>
          </div>

          <table class="info-table">
            <tr>
              <td class="label">Note No:</td>
              <td><strong>${e.noteNo||"-"}</strong></td>
              <td class="label">Date:</td>
              <td><strong>${e.date?new Date(e.date).toLocaleDateString("en-GB"):e.noteDate||"-"}</strong></td>
            </tr>
            <tr>
              <td class="label">Party Name:</td>
              <td colspan="3"><strong>${((A=e.partyId)==null?void 0:A.partyName)||e.partyName||((R=e.party)==null?void 0:R.partyName)||"-"}</strong></td>
            </tr>
            ${e.reason?`
            <tr>
              <td class="label">Reason / Remark:</td>
              <td colspan="3">${e.reason}</td>
            </tr>`:""}
            ${e.revertedInvoiceNo?`
            <tr>
              <td class="label">Reverted Invoice:</td>
              <td colspan="3">${e.revertedInvoiceNo} ${s?`(${s})`:""}</td>
            </tr>`:""}
          </table>

          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 40px;" class="text-center">Sr</th>
                <th>Description</th>
                <th class="text-right">Amount (₹)</th>
                <th class="text-right">Fine Weight (g)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="text-center">1</td>
                <td>
                  ${e.reason||(a?"Credit Note Adjustment":"Debit Note Adjustment")}
                  ${e.revertedInvoiceNo?`<br/><small style="color: #666;">Reverted from Inv: ${e.revertedInvoiceNo}</small>`:""}
                </td>
                <td class="text-right">
                  ${e.amount?`₹${parseFloat(e.amount).toLocaleString("en-IN")}`:"-"}
                  ${e.amount?`<br/><small style="color: #666;">(${a?"Credit":"Debit"} Payment)</small>`:""}
                </td>
                <td class="text-right">
                  ${e.fine?`${parseFloat(e.fine).toFixed(2)} g`:"-"}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr style="font-weight: bold; background: #f9fafb;">
                <td colspan="2" class="text-right">Total:</td>
                <td class="text-right">${e.amount?`₹${parseFloat(e.amount).toLocaleString("en-IN")}`:"-"}</td>
                <td class="text-right">${e.fine?`${parseFloat(e.fine).toFixed(2)} g`:"-"}</td>
              </tr>
            </tfoot>
          </table>

          <div class="footer">
            <div style="font-size: 10px; color: #777;">
              Printed on ${new Date().toLocaleString("en-GB")}
            </div>
            <div style="text-align: right;">
              <br/><br/>
              _______________________<br/>
              Authorized Signature
            </div>
          </div>
        </body>
      </html>
    `;const l=document.createElement("iframe");l.style.position="absolute",l.style.top="-9999px",l.style.left="-9999px",document.body.appendChild(l);const $=l.contentDocument||l.contentWindow.document;$.open(),$.write(d),$.close(),l.contentWindow.focus(),l.contentWindow.print(),setTimeout(()=>{document.body.removeChild(l)},1e3)};return t.jsxs(Z,{maxWidth:"xl",sx:{mt:4,mb:4},children:[t.jsxs(u,{sx:{mb:3},children:[t.jsx(_,{variant:"h4",component:"h1",gutterBottom:!0,children:r==="credit"?"Credit Notes":"Debit Notes"}),t.jsxs(m,{direction:"row",spacing:2,sx:{mt:2},children:[t.jsx(b,{variant:r==="credit"?"contained":"outlined",onClick:()=>x("credit"),sx:{flexGrow:1,...r==="credit"&&{background:i.success,boxShadow:"0 4px 12px rgba(16, 185, 129, 0.4)","&:hover":{background:i.successHover}}},children:"Credit Notes"}),t.jsx(b,{variant:r==="debit"?"contained":"outlined",onClick:()=>x("debit"),sx:{flexGrow:1,...r==="debit"&&{background:i.danger,boxShadow:"0 4px 12px rgba(239, 68, 68, 0.4)","&:hover":{background:i.dangerHover}}},children:"Debit Notes"})]})]}),t.jsx(V,{children:t.jsxs(ee,{children:[t.jsx(u,{sx:{mb:2,display:"flex",justifyContent:"flex-end"},children:t.jsxs(b,{variant:"contained",startIcon:t.jsx(te,{}),onClick:q,sx:{background:r==="credit"?i.success:i.danger,boxShadow:r==="credit"?"0 4px 12px rgba(16, 185, 129, 0.4)":"0 4px 12px rgba(239, 68, 68, 0.4)","&:hover":{background:r==="credit"?i.successHover:i.dangerHover}},children:["Add ",r==="credit"?"Credit":"Debit"," Note"]})}),t.jsx(ae,{component:re,children:t.jsxs(se,{children:[t.jsx(oe,{children:t.jsxs(w,{sx:{background:r==="credit"?i.success:i.danger},children:[t.jsx(n,{sx:{color:"#fff",fontWeight:600},children:"Note No"}),t.jsx(n,{sx:{color:"#fff",fontWeight:600},children:"Date"}),t.jsx(n,{sx:{color:"#fff",fontWeight:600},children:"Party Name"}),t.jsx(n,{sx:{color:"#fff",fontWeight:600},children:"Reason"}),t.jsx(n,{sx:{color:"#fff",fontWeight:600},children:"Amount (₹)"}),t.jsx(n,{sx:{color:"#fff",fontWeight:600},children:"Fine (g)"}),t.jsx(n,{sx:{color:"#fff",fontWeight:600},children:"Reverted Sauda / Invoice"}),t.jsx(n,{sx:{color:"#fff",fontWeight:600},children:"Actions"})]})}),t.jsxs(ne,{children:[T.map(e=>{var a,s,d;return t.jsxs(w,{hover:!0,children:[t.jsx(n,{children:t.jsx("strong",{children:e.noteNo||((a=e._id)==null?void 0:a.slice(-6))||e.id})}),t.jsx(n,{children:e.date?new Date(e.date).toLocaleDateString("en-GB"):e.noteDate}),t.jsx(n,{children:((s=e.partyId)==null?void 0:s.partyName)||e.partyName||((d=e.party)==null?void 0:d.partyName)||"-"}),t.jsx(n,{children:e.reason||"-"}),t.jsx(n,{sx:{fontWeight:600},children:e.amount?t.jsxs(u,{children:[t.jsxs("div",{children:["₹",parseFloat(e.amount).toLocaleString("en-IN")]}),t.jsx(ie,{label:r==="debit"?"Debit":"Credit",size:"small",color:r==="debit"?"error":"success",sx:{fontSize:"10px",height:"18px",mt:.5}})]}):"-"}),t.jsx(n,{sx:{fontWeight:600},children:e.fine?`${parseFloat(e.fine).toFixed(2)} g`:"-"}),t.jsx(n,{children:e.revertedInvoiceNo||e.revertedSaudas&&e.revertedSaudas.length>0?t.jsxs(u,{sx:{fontSize:"12px"},children:[e.revertedInvoiceNo&&t.jsxs("div",{style:{fontWeight:600,color:"#374151"},children:["Inv: ",e.revertedInvoiceNo]}),e.revertedSaudas&&e.revertedSaudas.length>0&&t.jsx("div",{style:{color:"#6b7280"},children:e.revertedSaudas.map(l=>`${l.saudaNo||"Sauda"} (${l.fine}g)`).join(", ")})]}):t.jsx(_,{variant:"caption",color:"text.secondary",children:"-"})}),t.jsx(n,{children:t.jsxs(m,{direction:"row",spacing:1,children:[t.jsx(k,{size:"small",onClick:()=>G(e),color:"primary",children:t.jsx(de,{})}),t.jsx(k,{size:"small",onClick:()=>K(e),color:"secondary",children:t.jsx(le,{})}),t.jsx(k,{size:"small",onClick:()=>J(e._id||e.id),color:"error",children:t.jsx(ce,{})})]})})]},e._id||e.id)}),T.length===0&&t.jsx(w,{children:t.jsx(n,{colSpan:8,align:"center",sx:{py:4},children:t.jsxs(_,{color:"text.secondary",children:["No ",r==="credit"?"credit":"debit"," notes found"]})})})]})]})})]})}),t.jsxs(he,{open:B,onClose:D,maxWidth:"sm",fullWidth:!0,children:[t.jsxs(xe,{children:[g?"Edit":"Add"," ",r==="credit"?"Credit":"Debit"," Note"]}),t.jsx(pe,{children:t.jsxs(m,{spacing:2,sx:{mt:1},children:[t.jsxs(m,{direction:{xs:"column",md:"row"},spacing:2,children:[t.jsx(u,{sx:{width:{xs:"100%",md:"50%"}},children:t.jsx(ue,{loading:O,fullWidth:!0,options:F,getOptionLabel:e=>e.partyName||"",isOptionEqualToValue:(e,a)=>(e==null?void 0:e._id)===(a==null?void 0:a._id),value:F.find(e=>e._id===o.partyId)||null,onChange:M,renderInput:e=>t.jsx(y,{...e,label:"Party Name",required:!0})})}),t.jsx(u,{sx:{width:{xs:"100%",md:"50%"}},children:t.jsx(y,{fullWidth:!0,label:"Date",type:"date",name:"noteDate",value:o.noteDate,onChange:j,InputLabelProps:{shrink:!0},required:!0})})]}),t.jsxs(m,{direction:{xs:"column",md:"row"},spacing:2,children:[t.jsx(y,{fullWidth:!0,label:"Amount (₹)",type:"number",name:"amount",value:o.amount,onChange:j,helperText:o.amount?`Party account me ${r==="debit"?"Debit (Incoming)":"Credit (Outgoing)"} payment record hoga`:"Rupee amount / payment",onInput:e=>{e.target.value=e.target.value.replace(/[^0-9.]/g,"")}}),t.jsx(y,{fullWidth:!0,label:"Fine (g)",type:"number",name:"fine",value:o.fine,onChange:j,helperText:o.fine?"Party ke latest invoice ke saude se revert ho jayega":"Pure metal fine (g)",onInput:e=>{e.target.value=e.target.value.replace(/[^0-9.]/g,"")}})]}),t.jsx(y,{fullWidth:!0,label:"Reason / Remark",name:"reason",value:o.reason,onChange:j,multiline:!0,rows:3})]})}),t.jsxs(ge,{children:[t.jsx(b,{onClick:D,children:"Cancel"}),t.jsx(b,{onClick:U,variant:"contained",startIcon:t.jsx(fe,{}),disabled:E,sx:{background:r==="credit"?i.success:i.danger,"&:hover":{background:r==="credit"?i.successHover:i.dangerHover}},children:E?"Saving...":g?"Update":"Save"})]})]})]})};export{Ce as default};
