import ExcelJS from 'exceljs';
import React,{useEffect,useMemo,useState} from 'react';
import {CalendarDays,ChevronLeft,ChevronRight,Plus,Search,List,LayoutGrid,Clock3,MapPin,CheckCircle2,Circle,AlertCircle,UserRound,Upload,Lock,Save,Filter,CalendarClock} from 'lucide-react';

const dateKey=d=>{const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
const startOfWeek=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const fmt=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
const errText=e=>e?.message||'Something went wrong.';

export function WeekStrip({events=[]}) {
 const [week,setWeek]=useState(()=>startOfWeek(new Date()));
 const days=Array.from({length:7},(_,i)=>{const d=new Date(week);d.setDate(d.getDate()+i);return d});
 const today=dateKey(new Date());
 return <section className="im-weekstrip">
  <div className="im-weekstrip-head"><div><span className="im-eyebrow">YOUR WEEK</span><h3>{new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</h3></div><div className="im-week-nav"><button onClick={()=>setWeek(d=>{const n=new Date(d);n.setDate(n.getDate()-7);return n})} aria-label="Previous week"><ChevronLeft/></button><button onClick={()=>setWeek(startOfWeek(new Date()))}>Today</button><button onClick={()=>setWeek(d=>{const n=new Date(d);n.setDate(n.getDate()+7);return n})} aria-label="Next week"><ChevronRight/></button></div></div>
  <div className="im-week-days">{days.map(d=>{const k=dateKey(d),count=events.filter(e=>dateKey(e.start_at)===k).length;return <div key={k} className={`im-week-day ${k===today?'today':''}`}><small>{d.toLocaleDateString('en-US',{weekday:'short'})}</small><b>{d.getDate()}</b>{count>0&&<i title={`${count} events`}>{count}</i>}</div>})}</div>
 </section>
}

export function TasksView({supabase,projects=[],employees=[],userId,canManage=false,currentEmployee=null}) {
 const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[view,setView]=useState('board'),[filter,setFilter]=useState('all'),[employeeFilter,setEmployeeFilter]=useState('all'),[search,setSearch]=useState(''),[showForm,setShowForm]=useState(false),[saving,setSaving]=useState(false);
 const [form,setForm]=useState({title:'',description:'',project_id:'',assigned_employee_id:'',assigned_user_id:'',status:'todo',priority:'medium',due_date:''});
 async function load(){
  if(!supabase)return;
  setLoading(true);setError('');
  // Fetch the task table by itself. Relationship joins can fail when Supabase
  // has no declared FK relationship, even though the task rows exist.
  const {data,error:fetchError}=await supabase.from('pms_tasks').select('*').order('created_at',{ascending:false});
  if(fetchError){setError(fetchError.message||'Unable to load tasks.');setRows([]);setLoading(false);return;}
  const projectById=new Map(projects.map(p=>[String(p.id),p]));
  const employeeById=new Map(employees.map(e=>[String(e.id),e]));
  const employeeByAuthId=new Map();
  employees.forEach(e=>{[e.auth_user_id,e.user_id].filter(Boolean).forEach(id=>employeeByAuthId.set(String(id),e));});
  const normalized=(data||[]).map(task=>{
   const project=projectById.get(String(task.project_id||task.source_project_id||''))||null;
   let employee=null;
   // For generated rows, the current project assignment is authoritative;
   // old task rows may contain a stale employee/auth ID after reassignment.
   if(project&&task.source_role){
    const field=task.source_role==='designer'?'assigned_designer_name':task.source_role==='pasting'?'assigned_pasting_name':task.source_role==='marketing'?'assigned_marketing_name':null;
    const assignedName=field?project[field]:null;
    if(assignedName)employee=employees.find(e=>String(e.full_name||'').trim().toLowerCase()===String(assignedName).trim().toLowerCase())||null;
   }
   if(!employee&&task.assigned_employee_id)employee=employeeById.get(String(task.assigned_employee_id))||null;
   if(!employee&&task.assigned_user_id)employee=employeeByAuthId.get(String(task.assigned_user_id))||null;
   return {...task,
    project_id:task.project_id||task.source_project_id||null,
    assigned_employee_id:employee?.id||task.assigned_employee_id||null,
    assigned_user_id:task.assigned_user_id||employee?.auth_user_id||employee?.user_id||null,
    projects:project?{project_name:project.project_name}:null,
    employee_directory:employee?{full_name:employee.full_name,avatar_url:employee.avatar_url}:null
   };
  });
  const approvalProjects=projects.filter(p=>{
   const label=String(p?.status_label||'').trim().toLowerCase();
   const status=String(p?.status||'').trim().toLowerCase();
   return label==='waiting for client approval'||status==='client_approval'||status==='waiting for client approval';
  });
  const normalizedWithProjectStatus=normalized.map(task=>{
   const project=projectById.get(String(task.project_id||''));
   const label=String(project?.status_label||'').trim().toLowerCase();
   const status=String(project?.status||'').trim().toLowerCase();
   const waitingApproval=label==='waiting for client approval'||status==='client_approval'||status==='waiting for client approval';
   return waitingApproval&&task.status!=='done'?{...task,status:'checking',project_status_driven:true}:task;
  });
  const linkedProjectIds=new Set(normalizedWithProjectStatus.map(t=>String(t.project_id||'')).filter(Boolean));
  const approvalProjectTasks=approvalProjects.filter(p=>!linkedProjectIds.has(String(p.id))).map(p=>{
   const assignedName=String(p.assigned_designer_name||'').trim().toLowerCase();
   const employee=employees.find(e=>String(e.full_name||'').trim().toLowerCase()===assignedName)||null;
   return {
    id:`project-approval-${p.id}`,
    title:'Client approval',
    description:p.status_comment||'Project is waiting for client approval.',
    project_id:p.id,
    assigned_employee_id:employee?.id||null,
    assigned_user_id:employee?.auth_user_id||employee?.user_id||null,
    status:'checking',
    priority:String(p.priority||'medium').toLowerCase(),
    due_date:p.deadline_date||'',
    projects:{project_name:p.project_name},
    employee_directory:employee?{full_name:employee.full_name,avatar_url:employee.avatar_url}:null,
    synthetic:true,
    project_status_driven:true
   };
  });
  setRows([...normalizedWithProjectStatus,...approvalProjectTasks]);setLoading(false);
 }
 useEffect(()=>{load();},[supabase,projects,employees]);
 const selectedEmployee=employees.find(e=>String(e.id)===String(employeeFilter));
 const visible=rows.filter(t=>{
  const employeeMatches=employeeFilter==='all'||String(t.assigned_employee_id||'')===String(employeeFilter)||Boolean(selectedEmployee&&t.assigned_user_id&&[selectedEmployee.auth_user_id,selectedEmployee.user_id].filter(Boolean).some(id=>String(id)===String(t.assigned_user_id)));
  return (filter==='all'||t.status===filter)&&employeeMatches&&(`${t.title} ${t.description||''} ${t.projects?.project_name||''} ${t.employee_directory?.full_name||''}`).toLowerCase().includes(search.toLowerCase());
 });
 async function exportTasks(){
  try {
    const cutoff=Date.now()-7*24*60*60*1000;
    const {data:updates,error:historyError}=await supabase
      .from('project_updates').select('*').order('created_at',{ascending:false});
    if(historyError) throw historyError;
    const grouped=new Map();
    for(const update of (updates||[])){
      const id=String(update.project_id||'');
      if(!id) continue;
      if(!grouped.has(id)) grouped.set(id,[]);
      grouped.get(id).push(update);
    }
    const rows=[];
    for(const [id,history] of grouped){
      const project=projects.find(p=>String(p.id)===id);
      const statusOf=row=>String(row?.status_label||row?.status||'').trim();
      const latestStatus=statusOf(history[0])||String(project?.status_label||project?.status||'').trim();
      if(!latestStatus) continue;
      let statusChange=history[0];
      for(let i=1;i<history.length;i++){
        if(statusOf(history[i])!==latestStatus) break;
        statusChange=history[i];
      }
      const time=statusChange?.created_at?new Date(statusChange.created_at):null;
      if(!time||Number.isNaN(time.getTime())||time.getTime()<cutoff) continue;
      rows.push([
        rows.length+1,
        project?.project_name||'',
        latestStatus,
        time.toLocaleString('en-GB',{timeZone:'Asia/Dhaka'}),
        project?.assigned_designer_name||'',
        project?.assigned_pasting_name||'',
        project?.assigned_marketing_name||'',
        project?.client_reference_name||''
      ]);
    }
    rows.sort((a,b)=>String(a[1]).localeCompare(String(b[1])));
    rows.forEach((r,i)=>r[0]=i+1);
    const workbook=new ExcelJS.Workbook();
    workbook.creator='Innovation Media';
    workbook.subject='Project status report';
    workbook.title='Innovation Media Project Status Report';
    workbook.created=new Date();
    const sheet=workbook.addWorksheet('Project Status',{
      pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,
        margins:{left:0.22,right:0.22,top:0.35,bottom:0.35,header:0.15,footer:0.15},
        horizontalDpi:300,verticalDpi:300}
    });
    sheet.columns=[
      {header:'#',key:'serial',width:5},
      {header:'Project',key:'project',width:29},
      {header:'Last Status',key:'status',width:19},
      {header:'Last Status Updated (Bangladesh Time)',key:'updated',width:31},
      {header:'Assigned Designer',key:'designer',width:23},
      {header:'Assigned Pasting',key:'pasting',width:23},
      {header:'Assigned Marketing Officer',key:'marketing',width:28},
      {header:'Client Reference',key:'client',width:25}
    ];
    const navy='FF123E70', orange='FFF07800', pale='FFE8F0FA', white='FFFFFFFF', ink='FF14243A';
    sheet.mergeCells('A1:H1');
    sheet.getCell('A1').value='INNOVATION MEDIA';
    sheet.getRow(1).height=31;
    sheet.getCell('A1').font={name:'Aptos Display',size:19,bold:true,color:{argb:white}};
    sheet.getCell('A1').fill={type:'pattern',pattern:'solid',fgColor:{argb:navy}};
    sheet.getCell('A1').alignment={vertical:'middle',horizontal:'center'};
    sheet.mergeCells('A2:H2');
    sheet.getCell('A2').value='PROJECT STATUS REPORT';
    sheet.getRow(2).height=35;
    sheet.getCell('A2').font={name:'Aptos Display',size:20,bold:true,color:{argb:white}};
    sheet.getCell('A2').fill={type:'pattern',pattern:'solid',fgColor:{argb:navy}};
    sheet.getCell('A2').alignment={vertical:'middle',horizontal:'center'};
    sheet.getCell('A2').border={bottom:{style:'medium',color:{argb:orange}}};
    sheet.mergeCells('A3:D3');
    sheet.mergeCells('E3:H3');
    const exported=new Date().toLocaleString('en-GB',{timeZone:'Asia/Dhaka'});
    sheet.getCell('A3').value='▦  Last 7 days status overview';
    sheet.getCell('E3').value=`▦  Exported: ${exported} (Bangladesh Time)`;
    sheet.getRow(3).height=27;
    ['A3','E3'].forEach(ref=>{
      const c=sheet.getCell(ref);
      c.font={name:'Aptos',size:10,bold:true,color:{argb:ink}};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF0F5FC'}};
      c.alignment={vertical:'middle',horizontal:'center'};
    });
    sheet.getRow(4).height=7;
    const header=sheet.getRow(5);
    header.values=sheet.columns.map(c=>c.header);
    header.height=39;
    header.eachCell(cell=>{
      cell.font={name:'Aptos',size:10,bold:true,color:{argb:white}};
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:orange}};
      cell.alignment={vertical:'middle',horizontal:'center',wrapText:true};
      cell.border={top:{style:'thin',color:{argb:white}},bottom:{style:'medium',color:{argb:'FFD85F00'}},left:{style:'thin',color:{argb:'FFFFA34D'}},right:{style:'thin',color:{argb:'FFFFA34D'}}};
    });
    const statusColor=value=>{
      const s=String(value||'').toLowerCase();
      if(s.includes('hold'))return {fill:'FFFFE2B8',font:'FF9A4B00'};
      if(s.includes('approval'))return {fill:'FFD9F2E2',font:'FF087A35'};
      if(s.includes('design'))return {fill:'FFDCEBFA',font:'FF1265A8'};
      if(s.includes('past'))return {fill:'FFEEDDF7',font:'FF7936A5'};
      if(s.includes('cancel'))return {fill:'FFFFE0E0',font:'FFB42318'};
      return {fill:'FFE5EAF1',font:'FF34445A'};
    };
    if(rows.length){
      rows.forEach((values,index)=>{
        const row=sheet.addRow(values);
        row.height=27;
        row.eachCell((cell,col)=>{
          cell.font={name:'Aptos',size:10,color:{argb:ink},bold:col===2};
          cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:index%2?pale:white}};
          cell.alignment={vertical:'middle',horizontal:col===1||col===3||col===4?'center':'left',wrapText:true};
          cell.border={top:{style:'hair',color:{argb:'FFD6E0EC'}},bottom:{style:'thin',color:{argb:'FFD6E0EC'}},left:{style:'thin',color:{argb:'FFE2E9F2'}},right:{style:'thin',color:{argb:'FFE2E9F2'}}};
        });
        const st= statusColor(values[2]);
        const cell=row.getCell(3);
        cell.font={name:'Aptos',size:10,bold:true,color:{argb:st.font}};
        cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:st.fill}};
        cell.alignment={vertical:'middle',horizontal:'center'};
      });
    } else {
      sheet.mergeCells('A6:H6');
      sheet.getCell('A6').value='No project status updates found in the last 7 days.';
      sheet.getCell('A6').alignment={horizontal:'center',vertical:'middle'};
    }
    sheet.autoFilter={from:'A5',to:'H'+Math.max(5,rows.length+5)};
    sheet.views=[{state:'frozen',ySplit:5,topLeftCell:'A6'}];
    sheet.pageSetup.printArea=`A1:H${Math.max(6,rows.length+5)}`;
    sheet.pageSetup.horizontalCentered=true;
    sheet.pageSetup.fitToPage=true;
    const buffer=await workbook.xlsx.writeBuffer();
    const blob=new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;
    link.download='innovation-media-project-status-report.xlsx';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  } catch(error) {
    setError(`Could not export Excel report: ${error?.message||'Unknown error'}`);
  }
}
 async function save(e){e.preventDefault();if(!canManage)return;setSaving(true);const emp=employees.find(x=>String(x.id)===String(form.assigned_employee_id));const payload={...form,project_id:form.project_id||null,assigned_employee_id:form.assigned_employee_id||null,assigned_user_id:emp?.auth_user_id||emp?.user_id||null,created_by:userId};const {error}=await supabase.from('pms_tasks').insert(payload);if(error)setError(errText(error));else{setShowForm(false);setForm({title:'',description:'',project_id:'',assigned_employee_id:'',assigned_user_id:'',status:'todo',priority:'medium',due_date:''});await load()}setSaving(false)}
 async function changeStatus(t,status){if(t.synthetic)return;const {error}=await supabase.from('pms_tasks').update({status,completed_at:status==='done'?new Date().toISOString():null}).eq('id',t.id);if(error)setError(errText(error));else load()}
 const columns=[['todo','To do'],['in_progress','In progress'],['checking','Checking'],['done','Done']];
 return <section className="im-workspace-view">
  <div className="im-view-heading"><div className="im-view-description"><p>{rows.filter(x=>x.status!=='done').length} open tasks across your projects</p></div><div className="im-toolbar-actions"><button className="outline" onClick={exportTasks}>Export</button>{canManage&&<button className="primary" onClick={()=>setShowForm(true)}><Plus size={17}/> New task</button>}<button className="outline" onClick={load} disabled={loading}>Refresh</button></div></div>
  <div className="im-toolbar"><div className="im-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search tasks or projects"/></div><div className="im-view-toggle"><button className={view==='board'?'active':''} onClick={()=>setView('board')}><LayoutGrid size={15}/> Board</button><button className={view==='list'?'active':''} onClick={()=>setView('list')}><List size={15}/> List</button></div></div>
  <div className="im-filter-row">{[['all','Everyone'],...columns].map(([v,l])=><button key={v} className={filter===v?'active':''} onClick={()=>setFilter(v)}>{l}<b>{v==='all'?rows.length:rows.filter(x=>x.status===v).length}</b></button>)}</div>
  <div className="im-filter-row im-employee-filter"><button className={employeeFilter==='all'?'active':''} onClick={()=>setEmployeeFilter('all')}>All employees</button>{employees.map(emp=><button key={emp.id} className={String(employeeFilter)===String(emp.id)?'active':''} onClick={()=>setEmployeeFilter(emp.id)}>{emp.full_name}</button>)}</div>
  {error&&<div className="im-inline-error">{error}</div>}
  {loading?<div className="im-empty">Loading tasks…</div>:view==='board'?<div className="im-kanban">{columns.map(([key,label])=><div className="im-kanban-col" key={key}><div className="im-kanban-head"><b>{label}</b><span>{visible.filter(t=>t.status===key).length}</span></div>{visible.filter(t=>t.status===key).map(t=><article className="im-task-card" key={t.id}><div className="im-task-project">{t.projects?.project_name||'General task'}{!t.synthetic&&<button onClick={()=>changeStatus(t,columns[(columns.findIndex(c=>c[0]===t.status)+1)%4][0])} title="Move to next status"><ChevronRight size={16}/></button>}</div><h4>{t.title}</h4>{t.description&&<p>{t.description}</p>}<div className="im-task-meta"><span className={`im-priority ${t.priority}`}>{t.priority}</span>{t.due_date&&<span className={new Date(t.due_date+'T23:59:59')<new Date()&&t.status!=='done'?'late':''}><Clock3 size={13}/>{fmt(t.due_date)}</span>}<span className="im-assignee">{t.employee_directory?.full_name||'Unassigned'}</span></div></article>)}{!visible.some(t=>t.status===key)&&<div className="im-empty-small">No tasks</div>}</div>)}</div>:<div className="im-task-list">{visible.map(t=><div className="im-task-row" key={t.id}><button className="im-task-check" onClick={()=>changeStatus(t,t.status==='done'?'todo':'done')}><CheckCircle2/></button><div><b>{t.title}</b><small>{t.projects?.project_name||'General'} · {t.employee_directory?.full_name||'Unassigned'}</small></div><span className={`im-priority ${t.priority}`}>{t.priority}</span><select value={t.status} onChange={e=>changeStatus(t,e.target.value)}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="checking">Checking</option><option value="done">Done</option></select></div>)}</div>}
  {showForm&&<div className="im-modal-back" onClick={()=>setShowForm(false)}><form className="im-modal" onClick={e=>e.stopPropagation()} onSubmit={save}><div className="im-modal-title"><h3>Create task</h3><button type="button" onClick={()=>setShowForm(false)}>×</button></div><label>Task title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label>Project<select value={form.project_id} onChange={e=>setForm({...form,project_id:e.target.value})}><option value="">General task</option>{projects.map(p=><option key={p.id} value={p.id}>{p.project_name}</option>)}</select></label><label>Assign employee<select value={form.assigned_employee_id} onChange={e=>setForm({...form,assigned_employee_id:e.target.value})}><option value="">Unassigned</option>{employees.map(x=><option key={x.id} value={x.id}>{x.full_name}</option>)}</select></label><div className="im-form-grid"><label>Priority<select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><label>Due date<input type="date" value={form.due_date} onChange={e=>setForm({...form,due_date:e.target.value})}/></label></div><div className="im-modal-actions"><button type="button" className="outline" onClick={()=>setShowForm(false)}>Cancel</button><button className="primary" disabled={saving}>{saving?'Saving…':'Create task'}</button></div></form></div>}
 </section>
}

export function CalendarView({supabase,projects=[],employees=[],currentEmployee=null,currentUserName='',currentUserEmail='',userId,canManage=false,events,setEvents}) {
 const [mode,setMode]=useState('month'),[month,setMonth]=useState(()=>new Date()),[selected,setSelected]=useState(()=>dateKey(new Date())),[showForm,setShowForm]=useState(false),[editId,setEditId]=useState(null),[saving,setSaving]=useState(false),[error,setError]=useState('');
 const [form,setForm]=useState({title:'',description:'',event_type:'meeting',project_id:'',assigned_user_ids:[],start_at:new Date().toISOString().slice(0,16),end_at:''});
 const assignableEmployees=useMemo(()=>{
  const byAuthId=new Map();
  employees.forEach(emp=>{
   const authId=emp.auth_user_id||emp.user_id;
   if(!authId)return;
   const key=String(authId);
   byAuthId.set(key,{...emp,auth_user_id:key});
  });
  if(userId){
   const key=String(userId);
   const linked=byAuthId.get(key);
   const loggedInName=currentEmployee?.full_name||currentUserName||currentUserEmail?.split('@')[0]||'Current user';
   byAuthId.set(key,{...(linked||{}),...(currentEmployee||{}),auth_user_id:key,full_name:currentEmployee?.full_name||linked?.full_name||loggedInName,id:currentEmployee?.id||linked?.id||`current-${key}`});
  }
  return [...byAuthId.values()].sort((a,b)=>String(a.full_name||'').localeCompare(String(b.full_name||'')));
 },[employees,currentEmployee,currentUserName,currentUserEmail,userId]);
 async function load(){const {data,error}=await supabase.from('pms_calendar_events').select('*').order('start_at');if(error)setError(error.message);else{setEvents(data||[]);setError('')}}
 useEffect(()=>{load()},[]);
 const monthStart=new Date(month.getFullYear(),month.getMonth(),1),gridStart=startOfWeek(monthStart);
 const days=Array.from({length:42},(_,i)=>{const d=new Date(gridStart);d.setDate(d.getDate()+i);return d});
 const dayEvents=events.filter(e=>dateKey(e.start_at)===selected);

 async function save(e){e.preventDefault();if(!canManage)return;setSaving(true);const payload={...form,project_id:form.project_id||null,start_at:new Date(form.start_at).toISOString(),end_at:form.end_at?new Date(form.end_at).toISOString():null,created_by:userId};const result=editId?await supabase.from('pms_calendar_events').update(payload).eq('id',editId):await supabase.from('pms_calendar_events').insert(payload);if(result.error)setError(errText(result.error));else{setShowForm(false);setEditId(null);setForm({title:'',description:'',event_type:'meeting',project_id:'',assigned_user_ids:[],start_at:new Date().toISOString().slice(0,16),end_at:''});await load()}setSaving(false)}
 async function remove(id){if(!canManage||!window.confirm('Delete this event?'))return;const {error}=await supabase.from('pms_calendar_events').delete().eq('id',id);if(error)setError(errText(error));else load()}
 return <section className="im-workspace-view">
  <div className="im-view-heading"><div className="im-view-description"><p>Meetings, site visits, reviews and deadlines in one place.</p></div>{canManage&&<button className="primary" onClick={()=>setShowForm(true)}><Plus size={17}/> Book time</button>}</div>
  <div className="im-calendar-tabs"><button className={mode==='month'?'active':''} onClick={()=>setMode('month')}>Month</button><button className={mode==='agenda'?'active':''} onClick={()=>setMode('agenda')}>Agenda</button></div>
  <div className="im-calendar-layout"><div className="im-month-panel"><div className="im-month-head"><h3>{month.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</h3><div><button onClick={()=>{setMonth(new Date());setSelected(dateKey(new Date()))}}>Today</button><button onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}><ChevronLeft/></button><button onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}><ChevronRight/></button></div></div>{mode==='month'?<><div className="im-calendar-grid">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><b key={d}>{d}</b>)}{days.map(d=>{const k=dateKey(d),ev=events.filter(e=>dateKey(e.start_at)===k);return <button key={k} className={`${d.getMonth()!==month.getMonth()?'muted':''} ${k===selected?'selected':''}`} onClick={()=>setSelected(k)}><span>{d.getDate()}</span>{ev.slice(0,2).map(e=><i key={e.id}>{e.title}</i>)}</button>})}</div></>:<div className="im-agenda-list">{[...events].sort((a,b)=>new Date(a.start_at)-new Date(b.start_at)).map(e=><button key={e.id} onClick={()=>setSelected(dateKey(e.start_at))}><b>{fmt(e.start_at)}</b><span><strong>{e.title}</strong><small>{e.event_type} · {new Date(e.start_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small></span></button>)}</div>}</div>
  <aside className="im-day-panel"><div className="im-day-head"><div><h3>{selected===dateKey(new Date())?'Today':new Date(selected+'T12:00:00').toLocaleDateString('en-US',{weekday:'long'})}</h3><p>{new Date(selected+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</p></div><button onClick={()=>setShowForm(true)} disabled={!canManage}><Plus/></button></div>{dayEvents.length?dayEvents.map(e=><article className="im-event-card" key={e.id}><small>{new Date(e.start_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})} · {e.event_type}</small><b>{e.title}</b>{e.description&&<p>{e.description}</p>}{canManage&&<div className="im-event-actions"><button onClick={()=>{setEditId(e.id);setForm({title:e.title||'',description:e.description||'',event_type:e.event_type||'meeting',project_id:e.project_id||'',assigned_user_ids:e.assigned_user_ids||[],start_at:new Date(e.start_at).toISOString().slice(0,16),end_at:e.end_at?new Date(e.end_at).toISOString().slice(0,16):''});setShowForm(true)}}>Edit</button><button onClick={()=>remove(e.id)}>Cancel</button></div>}</article>):<div className="im-empty">No scheduled events for this day.</div>}</aside></div>
  {error&&<div className="im-inline-error">{error.includes('pms_calendar_events')||error.toLowerCase().includes('does not exist')?'Calendar database setup is required. Run SUPABASE_REDESIGN_SETUP.sql in Supabase SQL Editor.':error}</div>}
  {showForm&&<div className="im-modal-back" onClick={()=>setShowForm(false)}><form className="im-modal" onClick={e=>e.stopPropagation()} onSubmit={save}><div className="im-modal-title"><h3>{editId?'Edit schedule':'Book time'}</h3><button type="button" onClick={()=>{setShowForm(false);setEditId(null)}}>×</button></div><label>Event title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Type<select value={form.event_type} onChange={e=>setForm({...form,event_type:e.target.value})}><option value="meeting">Meeting</option><option value="site_visit">Site visit</option><option value="design_review">Design review</option><option value="pasting">Pasting</option><option value="deadline">Deadline</option><option value="other">Other</option></select></label><label>Project<select value={form.project_id} onChange={e=>setForm({...form,project_id:e.target.value})}><option value="">No project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.project_name}</option>)}</select></label><label>Start<input required type="datetime-local" value={form.start_at} onChange={e=>setForm({...form,start_at:e.target.value})}/></label><label>End<input type="datetime-local" value={form.end_at} onChange={e=>setForm({...form,end_at:e.target.value})}/></label><label>Assign employees<select multiple value={form.assigned_user_ids} onChange={e=>setForm({...form,assigned_user_ids:[...e.target.selectedOptions].map(x=>x.value)})}>{assignableEmployees.map(x=><option key={x.auth_user_id} value={x.auth_user_id}>{x.full_name}{String(x.auth_user_id)===String(userId)?' (You)':''}</option>)}</select></label><div className="im-modal-actions"><button type="button" className="outline" onClick={()=>setShowForm(false)}>Cancel</button><button className="primary" disabled={saving}>{saving?'Saving…':'Save event'}</button></div></form></div>}
 </section>
}

export function ProfileSettingsView({supabase,userId,userEmail,employee,onSaved}) {
 const [name,setName]=useState(employee?.full_name||''),[phone,setPhone]=useState(employee?.phone||''),[address,setAddress]=useState(employee?.address||''),[photo,setPhoto]=useState(null),[preview,setPreview]=useState(employee?.avatar_url||''),[current,setCurrent]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 useEffect(()=>{setName(employee?.full_name||'');setPhone(employee?.phone||'');setAddress(employee?.address||'');setPreview(employee?.avatar_url||'')},[employee]);
 async function saveProfile(e){e.preventDefault();setBusy(true);setError('');setMessage('');let patch={full_name:name,phone,address};if(photo){const ext=(photo.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';const path=`${userId}/profile.${ext}`;const {error:up}=await supabase.storage.from('employee-photos').upload(path,photo,{upsert:true,contentType:photo.type,cacheControl:'3600'});if(up){setError(up.message);setBusy(false);return}const {data}=supabase.storage.from('employee-photos').getPublicUrl(path);patch.avatar_url=data.publicUrl;patch.avatar_path=path}
 const {data:updatedProfile,error}=await supabase.from('employee_directory').update(patch).eq('auth_user_id',userId).select('id').maybeSingle();if(error||!updatedProfile){setError(error?.message||'Your employee account is not linked to this login. Ask an administrator to link the Auth User ID first.');setBusy(false);return}
 const {error:profileError}=await supabase.rpc('pms_update_own_profile_name',{p_full_name:name});if(profileError){setError(profileError.message);setBusy(false);return}await supabase.auth.updateUser({data:{full_name:name}});setMessage('Profile updated successfully.');onSaved?.(name);setBusy(false)}
 async function changePassword(e){e.preventDefault();setError('');setMessage('');if(!current){setError('Enter your current password first.');return}if(password.length<8){setError('Password must be at least 8 characters.');return}if(password!==confirm){setError('New password and confirmation do not match.');return}setBusy(true);const {error:verifyError}=await supabase.auth.signInWithPassword({email:userEmail,password:current});if(verifyError){setError('Current password is incorrect.');setBusy(false);return}const {error}=await supabase.auth.updateUser({password});if(error)setError(error.message);else{setPassword('');setConfirm('');setCurrent('');setMessage('Password changed successfully.')}setBusy(false)}
 return <section className="im-workspace-view"><div className="im-view-heading"><div className="im-view-description"><p>Update your personal information and account security.</p></div></div><div className="im-profile-grid"><form className="im-profile-card" onSubmit={saveProfile}><div className="im-profile-photo"><div>{preview?<img src={preview} alt="Profile"/>:<UserRound/>}</div><label className="outline"><Upload size={15}/> Change photo<input type="file" accept="image/*" hidden onChange={e=>{const f=e.target.files?.[0];if(f){setPhoto(f);setPreview(URL.createObjectURL(f))}}}/></label></div><label>Full name<input required value={name} onChange={e=>setName(e.target.value)}/></label><label>Phone number<input value={phone} onChange={e=>setPhone(e.target.value)}/></label><label>Address<input value={address} onChange={e=>setAddress(e.target.value)}/></label><button className="primary" disabled={busy}>Save profile</button></form><form className="im-profile-card" onSubmit={changePassword}><h3>Change password</h3><p>Use a strong password that you do not use elsewhere.</p><label>Current password<input type="password" required value={current} onChange={e=>setCurrent(e.target.value)} autoComplete="current-password"/></label><label>New password<input type="password" minLength="8" required value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password"/></label><label>Confirm new password<input type="password" minLength="8" required value={confirm} onChange={e=>setConfirm(e.target.value)} autoComplete="new-password"/></label><button className="primary" disabled={busy}>Update password</button></form></div>{message&&<div className="im-success">{message}</div>}{error&&<div className="im-inline-error">{error}</div>}</section>
}

export function EmployeeCards({employees=[],projects=[],onSelect,supabase}) {
 const [tasks,setTasks]=useState([]);
 const [taskLoadError,setTaskLoadError]=useState(false);
 useEffect(()=>{let alive=true;if(!supabase)return;supabase.from('pms_tasks').select('id,title,assigned_employee_id,status,due_date').then(({data,error})=>{if(!alive)return;setTasks(data||[]);setTaskLoadError(Boolean(error))});return()=>{alive=false}},[supabase]);
 const active=p=>{const s=String(p.status_label||p.status||'').toLowerCase();return !s.includes('cancel')&&!s.includes('hold')&&!s.includes('handover')&&!s.includes('completed')};
 const counts=e=>({running:projects.filter(p=>[p.assigned_designer_name,p.assigned_pasting_name,p.assigned_marketing_name].includes(e.full_name)&&active(p)).length,completed:projects.filter(p=>[p.assigned_designer_name,p.assigned_pasting_name,p.assigned_marketing_name].includes(e.full_name)&&(String(p.status_label||p.status||'').toLowerCase().includes('completed')||String(p.status_label||p.status||'').toLowerCase().includes('handover'))).length,hold:projects.filter(p=>[p.assigned_designer_name,p.assigned_pasting_name,p.assigned_marketing_name].includes(e.full_name)&&String(p.status||p.status_label||'').toLowerCase().includes('hold')).length,openTasks:tasks.filter(t=>t.assigned_employee_id===e.id&&t.status!=='done').length,doneTasks:tasks.filter(t=>t.assigned_employee_id===e.id&&t.status==='done').length});
 const weekStart=startOfWeek(new Date());
 const days=Array.from({length:7},(_,i)=>{const d=new Date(weekStart);d.setDate(d.getDate()+i);return d});
 const roles=[...new Set(employees.map(e=>(e.role==='chief_designer'?'graphics_designer':e.role)||'other'))];
 return <div className="im-team-view"><div className="im-role-summary">{roles.map(role=><div key={role}><span>{role==='graphics_designer'?'Graphics Designer (incl. Chief Designer)':role.replaceAll('_',' ')}</span><b>{employees.filter(e=>((e.role==='chief_designer'?'graphics_designer':e.role)||'other')===role).length}</b></div>)}</div><div className="im-employee-cards">{employees.map(e=>{const c=counts(e);const weekTasks=tasks.filter(t=>t.assigned_employee_id===e.id&&t.due_date&&new Date(`${t.due_date}T12:00:00`)>=weekStart&&new Date(`${t.due_date}T12:00:00`)<new Date(weekStart.getTime()+7*86400000));const values=days.map(d=>weekTasks.filter(t=>new Date(`${t.due_date}T12:00:00`).getDay()===d.getDay()).length);const max=Math.max(...values,1);const hasWorkload=values.some(v=>v>0);return <button type="button" className="im-employee-card" key={e.id} onClick={()=>onSelect?.(e)}><div className="im-employee-card-head"><div className="employee-list-avatar">{e.avatar_url?<img src={e.avatar_url} alt={`${e.full_name} profile`}/>:String(e.full_name||'U').charAt(0)}</div><span className={`status ${e.is_active?'active':'inactive'}`}>{e.is_active?'Active':'Inactive'}</span></div><h3>{e.full_name}</h3><small>{(e.role||'Employee').replaceAll('_',' ')}</small><div className={`im-workload-chart ${hasWorkload?'has-data':'no-data'}`} aria-label={`Weekly task workload for ${e.full_name}`}>
 {hasWorkload?<><div className="im-workload-bars">{values.map((v,i)=><div className="im-workload-bar-column" key={dateKey(days[i])}><span className="im-workload-value">{v||''}</span><div className="im-workload-bar-track"><i style={{height:`${Math.max(v?12:0,(v/max)*100)}%`}}/></div><small>{days[i].toLocaleDateString('en-US',{weekday:'short'})}</small></div>)}</div><div className="im-workload-caption">Weekly tasks by due date</div></>:<div className="im-workload-empty">{taskLoadError?'Task data unavailable':'No workload data this week'}</div>}
 </div><div className="im-employee-stats"><span><b>{c.running}</b>Running</span><span><b>{c.completed}</b>Completed</span><span><b>{c.hold}</b>Hold</span><span><b>{c.openTasks}</b>Open tasks</span></div></button>})}</div></div>
}
