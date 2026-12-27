import React,{useEffect,useMemo,useRef,useState} from 'react';
import{WeekStrip,TasksView,CalendarView,ProfileSettingsView,EmployeeCards}from'./WorkspaceViews.jsx';
import{createRoot}from'react-dom/client';
import{createClient}from'@supabase/supabase-js';
import{LayoutDashboard,FolderKanban,Users,UserRound,ChartNoAxesCombined,Settings,LogOut,Plus,Search,RefreshCw,Menu,X,Wallet,CheckCircle2,Clock3,AlertCircle,Building2,CalendarDays,MapPin,Phone,ArrowUpRight,Pencil,Trash2,MessageCircle,Bell,CheckCheck,FileText,Download,Printer,PanelLeftClose,PanelLeftOpen,Sun,Moon,List,Grid2X2,ClipboardList,UserCog,ChevronDown,ContactRound,ReceiptText,Gauge,UsersRound,BellRing,ShieldCheck,Database}from'lucide-react';
import'./style.css';
const authStorage={getItem:key=>(localStorage.getItem('im_remember_me')==='false'?sessionStorage:localStorage).getItem(key),setItem:(key,value)=>(localStorage.getItem('im_remember_me')==='false'?sessionStorage:localStorage).setItem(key,value),removeItem:key=>{localStorage.removeItem(key);sessionStorage.removeItem(key)}};
const supabase=createClient(import.meta.env.VITE_SUPABASE_URL||'https://rytvfsgzcvkqkjbsnffj.supabase.co',import.meta.env.VITE_SUPABASE_ANON_KEY||'sb_publishable_E6-D7utrnUF-zzN1gi_VAw_uTx05mR',{auth:{storage:authStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const statusToEnum=(v)=>({'Design Running':'design_started','Waiting for client approval':'client_approval','Design approved':'design_completed','Waiting for pasting':'pasting','Hold':'hold','Project Handover Done':'handover_completed','Cancelled':'cancelled','Project Cancelled':'cancelled'}[String(v||'').trim()]||String(v||'design_started').trim().toLowerCase());
const enumToStatus=(v)=>({'design_started':'Design Running','client_approval':'Waiting for client approval','design_completed':'Design approved','pasting':'Waiting for pasting','handover_completed':'Project Handover Done','cancelled':'Cancelled','hold':'Hold','printing':'Printing'}[v]||v||'Design Running');
const whatsappLink=(value)=>{let digits=String(value||'').replace(/\D/g,'');if(digits.startsWith('00'))digits=digits.slice(2);if(digits.startsWith('0'))digits='880'+digits.slice(1);return digits.length>=10?`https://wa.me/${digits}`:''};
const isProjectCompleted=(p)=>p?.status==='handover_completed'||String(p?.status_label||'').toLowerCase().includes('handover done')||String(p?.status_label||'').toLowerCase()==='completed';
const isProjectOnHold=(p)=>p?.status==='hold'||String(p?.status_label||'').trim().toLowerCase()==='hold';
const isProjectCancelled=(p)=>p?.status==='cancelled'||String(p?.status_label||'').toLowerCase().includes('cancel');
const isProjectInProgress=(p)=>!isProjectCompleted(p)&&!isProjectOnHold(p)&&!isProjectCancelled(p);
const isProjectRunningOrHold=(p)=>{
 // The Projects table displays status_label, so use it as the primary
 // source for the employee workload count. Fall back to the enum status
 // only when the displayed label is missing or cannot be recognized.
 const normalize=(value)=>({
  'design_started':'design_started','design running':'design_started',
  'client_approval':'client_approval','waiting for client approval':'client_approval',
  'design_completed':'design_completed','design approved':'design_completed',
  'pasting':'pasting','waiting for pasting':'pasting',
  'hold':'hold',
  'handover_completed':'handover_completed','project handover done':'handover_completed','completed':'handover_completed',
  'cancelled':'cancelled','project cancelled':'cancelled',
  'printing':'printing'
 }[String(value||'').trim().toLowerCase()]||'');
 const label=normalize(p?.status_label);
 const status=normalize(p?.status);
 const effectiveStatus=label||status;
 return ['design_started','client_approval','design_completed','pasting','hold'].includes(effectiveStatus);
};
const SUPER_ADMIN_UID='bc251129-3b29-4111-8f59-e68a577a1501';
const ROLE_OPTIONS=[['boss','Boss'],['chief_designer','Chief Designer'],['graphics_designer','Graphics Designer'],['marketing','Marketing Officer'],['operations','Operations Officer'],['pasting','Pasting / Installation'],['account_manager','Account Manager']];
const PERMISSION_FIELDS=[['can_view_projects','View Projects'],['can_edit_projects','Create / Edit Projects'],['can_manage_clients','Manage Clients'],['can_view_reports','View Reports & Performance'],['can_view_payments','View Financial Information'],['can_update_payments','Update Payment Information'],['can_manage_billing','Manage Quotations & Invoices'],['can_manage_users','Manage User Accounts'],['can_manage_employees','Manage Employees']];
const nav=[['Dashboard',LayoutDashboard,'dashboard'],['Projects',FolderKanban,'can_view_projects'],['Tasks',ClipboardList,'tasks'],['Calendar',CalendarDays,'calendar'],['Clients',ContactRound,'can_manage_clients'],['Billing',ReceiptText,'billing'],['Reports',ChartNoAxesCombined,'can_view_reports'],['Performance',Gauge,'can_view_reports'],['Notifications',BellRing,'notifications'],['Employees',UserRound,'can_manage_employees']];
function App(){
 const [rememberMe,setRememberMe]=useState(()=>localStorage.getItem('im_remember_me')!=='false');
 const [session,setSession]=useState(null),[page,setPage]=useState('Dashboard'),[loading,setLoading]=useState(true),[error,setError]=useState(''),[projects,setProjects]=useState([]),[clients,setClients]=useState([]),[employees,setEmployees]=useState([]),[query,setQuery]=useState(''),[projectStatusFilter,setProjectStatusFilter]=useState('all'),[modal,setModal]=useState(false),[mobile,setMobile]=useState(false),[saving,setSaving]=useState(false),[employeeModal,setEmployeeModal]=useState(false),[clientModal,setClientModal]=useState(false),[editClientId,setEditClientId]=useState(null),[editEmployeeId,setEditEmployeeId]=useState(null),[editProjectId,setEditProjectId]=useState(null),[historyProject,setHistoryProject]=useState(null),[historyRows,setHistoryRows]=useState([]),[historyAuthors,setHistoryAuthors]=useState({}),[historyLoading,setHistoryLoading]=useState(false),[clientForm,setClientForm]=useState({company_name:'',contact_name:'',designation:'',mobile:'',whatsapp:''}),[employeeForm,setEmployeeForm]=useState({full_name:'',role:'graphics_designer',phone:'',whatsapp:'',user_id:'',password:''});
 const [employeePhotoFile,setEmployeePhotoFile]=useState(null),[employeePhotoPreview,setEmployeePhotoPreview]=useState(''),[removeEmployeePhoto,setRemoveEmployeePhoto]=useState(false);
 const [notifications,setNotifications]=useState([]),[notificationLoading,setNotificationLoading]=useState(false),[notificationToast,setNotificationToast]=useState(null),[toastEnabled,setToastEnabled]=useState(()=>localStorage.getItem('im_notification_toast')!=='false');
 const seenNotificationIds=useRef(new Set());
 const [isSuperAdmin,setIsSuperAdmin]=useState(false),[userRole,setUserRole]=useState(null),[userName,setUserName]=useState(''),[clockNow,setClockNow]=useState(()=>new Date()),[rolePermissions,setRolePermissions]=useState({}),[rolePermissionsByRole,setRolePermissionsByRole]=useState({}),[permissionSaving,setPermissionSaving]=useState(false),[permissionLoading,setPermissionLoading]=useState(false);
 const [reportPeriod,setReportPeriod]=useState('weekly');const [reportDate,setReportDate]=useState(new Date().toISOString().slice(0,10));
  const [sidebarCollapsed,setSidebarCollapsed]=useState(()=>localStorage.getItem('im_sidebar_collapsed')==='true');
  const [sidebarOpenGroup,setSidebarOpenGroup]=useState('');
  const [employeeRoleFilter,setEmployeeRoleFilter]=useState('all');
  const [employeeSearch,setEmployeeSearch]=useState('');
  const [darkMode,setDarkMode]=useState(()=>localStorage.getItem('im_theme')==='dark');
  const [projectView,setProjectView]=useState(()=>localStorage.getItem('im_project_view')||'table');
  const [calendarEvents,setCalendarEvents]=useState([]);const [selectedEmployee,setSelectedEmployee]=useState(null);const [employeeView,setEmployeeView]=useState(()=>localStorage.getItem('im_employee_view')||'cards');const [vcardEmployee,setVcardEmployee]=useState(null),[vcardForm,setVcardForm]=useState({}),[vcardPhotoFile,setVcardPhotoFile]=useState(null),[vcardSaving,setVcardSaving]=useState(false),[vcardError,setVcardError]=useState('');
 const [form,setForm]=useState({project_name:'',client_id:'',project_location:'',work_types:[],client_requirement:'',start_date:'',handover_date:'',assigned_designer_name:'',assigned_pasting_name:'',assigned_marketing_name:'',client_reference_name:'',status_label:'Design Running',status_comment:'',priority:'Normal',deadline_date:'',revision_count:0,total_bill:0,advance:0,paid_on_completion:0});
 useEffect(()=>{supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false)});const{data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{if(session){loadData();loadSecurity()}else{setIsSuperAdmin(false);setUserRole(null);setUserName('');setRolePermissions({})}},[session]);
  useEffect(()=>{document.documentElement.dataset.theme=darkMode?'dark':'light';localStorage.setItem('im_theme',darkMode?'dark':'light')},[darkMode]);
  useEffect(()=>{localStorage.setItem('im_sidebar_collapsed',String(sidebarCollapsed))},[sidebarCollapsed]);
  useEffect(()=>{localStorage.setItem('im_project_view',projectView)},[projectView]);useEffect(()=>{localStorage.setItem('im_employee_view',employeeView)},[employeeView]);
  useEffect(()=>{if(!session)return;supabase.from('pms_calendar_events').select('id,title,start_at,event_type').gte('start_at',new Date(new Date().setDate(new Date().getDate()-7)).toISOString()).lte('start_at',new Date(new Date().setDate(new Date().getDate()+21)).toISOString()).then(({data})=>setCalendarEvents(data||[]))},[session]);
 useEffect(()=>{
  const uid=session?.user?.id;
  if(!uid){setNotifications([]);setNotificationToast(null);seenNotificationIds.current=new Set();return}
  let active=true;
  const canSee=n=>uid===SUPER_ADMIN_UID||n?.recipient_id===uid||userRole==='boss';
  const refreshNotifications=async({initial=false}={})=>{
   const {data,error}=await supabase.from('notifications').select('*').order('created_at',{ascending:false}).limit(50);
   if(!active)return;
   if(error){setError(error.message);return}
   const rows=data||[];
   setNotifications(rows);
   if(initial){
    rows.forEach(n=>seenNotificationIds.current.add(n.id));
    const unread=rows.find(n=>!n.is_read&&canSee(n));
    if(unread&&toastEnabled)setNotificationToast(unread);
    return;
   }
   // Detect notifications created since the previous check, even without Realtime.
   rows.filter(canSee).reverse().forEach(n=>{
    if(n.id&&!seenNotificationIds.current.has(n.id)){
     seenNotificationIds.current.add(n.id);
     if(toastEnabled)setNotificationToast(n);
    }
   });
  };
  refreshNotifications({initial:true});
  const channel=supabase.channel('notifications-live-'+uid)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications'},payload=>{
    const n=payload.new;
    if(n&&canSee(n)&&n.id&&!seenNotificationIds.current.has(n.id)){
     seenNotificationIds.current.add(n.id);
     if(toastEnabled)setNotificationToast(n);
    }
    refreshNotifications();
   }).subscribe();
  // Fallback polling catches new rows if Supabase Realtime is unavailable or not enabled.
  const pollId=setInterval(()=>refreshNotifications(),4000);
  return()=>{active=false;clearInterval(pollId);supabase.removeChannel(channel)};
 },[session?.user?.id,isSuperAdmin,userRole,toastEnabled]);
 useEffect(()=>{if(!notificationToast)return;const timer=setTimeout(()=>setNotificationToast(null),6500);return()=>clearTimeout(timer)},[notificationToast]);
 function toggleToast(){setToastEnabled(v=>{const next=!v;localStorage.setItem('im_notification_toast',String(next));if(!next)setNotificationToast(null);return next})}
  useEffect(()=>{const timer=setInterval(()=>setClockNow(new Date()),1000);return()=>clearInterval(timer)},[]);
 const currentEmployee=employees.find(e=>(e.auth_user_id||e.user_id)===session?.user?.id)
  ||employees.find(e=>e.email&&e.email.toLowerCase()===session?.user?.email?.toLowerCase())
  ||employees.find(e=>(e.full_name||'').trim().toLowerCase()===(userName||'').trim().toLowerCase());
 const employeeRoleOptions=useMemo(()=>{
  const normalizeRole=e=>(e.role==='chief_designer'?'graphics_designer':e.role)||'other';
  const roles=[...new Set(employees.map(normalizeRole))];
  const labelFor=role=>({
   graphics_designer:'Graphics Designer (Incl. Chief Designer)',
   marketing:'Marketing',
   pasting:'Pasting',
   operations:'Operations',
   boss:'Boss',
   account_manager:'Account Manager'
  }[role]||role.replaceAll('_',' ').replace(/\\b\\w/g,c=>c.toUpperCase()));
  return roles.map(role=>({role,label:labelFor(role),count:employees.filter(e=>normalizeRole(e)===role).length}));
 },[employees]);
 const can=(key)=>isSuperAdmin||rolePermissions[key]===true;
 async function loadSecurity(){setPermissionLoading(true);const uid=session?.user?.id;const {data:profile,error:pe}=await supabase.from('profiles').select('full_name,role,is_active').eq('id',uid).maybeSingle();const fallbackName=uid===SUPER_ADMIN_UID?'Ashik Al Asad':(session?.user?.user_metadata?.full_name||session?.user?.email?.split('@')[0]||'User');setUserName(uid===SUPER_ADMIN_UID?'Ashik Al Asad':(profile?.full_name?.trim()||fallbackName));if(pe)setError(pe.message);if(uid===SUPER_ADMIN_UID){setIsSuperAdmin(true);setUserRole('super_admin');const {data,error}=await supabase.from('role_permissions').select('*');if(error)setError(error.message);else setRolePermissionsByRole(Object.fromEntries((data||[]).map(x=>[x.role,x])));setPermissionLoading(false);return}setIsSuperAdmin(false);if(!profile||profile.is_active===false){setError('Your account role is not active. Contact Super Admin.')}else{setUserRole(profile.role);const {data:perm,error}=await supabase.from('role_permissions').select('*').eq('role',profile.role).maybeSingle();if(error)setError(error.message);setRolePermissions(perm||{})}setPermissionLoading(false)}
 async function loadRoleMatrix(){if(!isSuperAdmin)return;setPermissionLoading(true);const {data,error}=await supabase.from('role_permissions').select('*');if(error)setError(error.message);else setRolePermissionsByRole(Object.fromEntries((data||[]).map(x=>[x.role,x])));setPermissionLoading(false)}
 async function saveRolePermission(role,key,value){if(!isSuperAdmin)return;setPermissionSaving(true);const next={...(rolePermissionsByRole[role]||{}),[key]:value};const {error}=await supabase.from('role_permissions').upsert({role,...next,updated_at:new Date().toISOString()},{onConflict:'role'});if(error)setError(error.message);else setRolePermissionsByRole(v=>({...v,[role]:next}));setPermissionSaving(false)}
 async function loadData(){setError('');const [p,c,e]=await Promise.all([supabase.from('projects').select('*,clients(company_name,contact_name,whatsapp)').order('created_at',{ascending:false}),supabase.from('clients').select('*').order('company_name'),supabase.from('employee_directory').select('*').order('full_name')]);if(p.error)setError(p.error.message);setProjects(p.data||[]);setClients(c.data||[]);setEmployees(e.data||[])}
 async function loadNotifications(){if(!session?.user?.id)return;setNotificationLoading(true);const {data,error}=await supabase.from('notifications').select('*').order('created_at',{ascending:false}).limit(50);if(error)setError(error.message);else setNotifications(data||[]);setNotificationLoading(false)}
 async function markNotificationRead(id){const item=notifications.find(n=>n.id===id);if(!item||item.is_read)return;const stamp=new Date().toISOString();const {error}=await supabase.from('notifications').update({is_read:true,read_at:stamp}).eq('id',id);if(error)setError(error.message);else setNotifications(rows=>rows.map(n=>n.id===id?{...n,is_read:true,read_at:stamp}:n))}
 async function markAllNotificationsRead(){if(!notifications.some(n=>!n.is_read))return;const stamp=new Date().toISOString();const {error}=await supabase.from('notifications').update({is_read:true,read_at:stamp}).eq('is_read',false);if(error)setError(error.message);else setNotifications(rows=>rows.map(n=>({...n,is_read:true,read_at:stamp})))}
 async function openNotification(item){await markNotificationRead(item.id);if(item.project_id){const project=projects.find(p=>p.id===item.project_id);setPage('Projects');setQuery(project?.project_name||'')}else setPage('Dashboard')}
 async function login(ev){ev.preventDefault();setSaving(true);setError('');localStorage.setItem('im_remember_me',rememberMe?'true':'false');const fd=new FormData(ev.currentTarget);const{error}=await supabase.auth.signInWithPassword({email:fd.get('email'),password:fd.get('password')});if(error)setError(error.message);setSaving(false)}
 async function logout(){await supabase.auth.signOut();setSession(null)}
 async function createProject(ev){
  ev.preventDefault();if(!can('can_edit_projects')){setError('Permission denied');return}setSaving(true);setError('');
  const payload={...form,client_id:form.client_id||null,progress:Number(form.progress||0),status_label:form.status_label||'Design Running',status:statusToEnum(form.status_label),priority:form.priority||'Normal',deadline_date:form.deadline_date||null,revision_count:Number(form.revision_count||0),assigned_designer_name:form.assigned_designer_name||null,assigned_pasting_name:form.assigned_pasting_name||null,assigned_marketing_name:form.assigned_marketing_name||null,client_reference_name:form.client_reference_name||null};if(!can('can_update_payments')){const oldPayment=editProjectId?projects.find(x=>x.id===editProjectId):null;payload.total_bill=oldPayment?.total_bill??0;payload.advance=oldPayment?.advance??0;payload.paid_on_completion=oldPayment?.paid_on_completion??0;}delete payload.id;
  let result,historyError='';
  if(editProjectId){
   const old=projects.find(x=>x.id===editProjectId);
   result=await supabase.from('projects').update(payload).eq('id',editProjectId);
   if(!result.error){
    const changed=[];
    if(Number(old?.progress||0)!==Number(payload.progress))changed.push(`Progress ${old?.progress||0}% → ${payload.progress}%`);
    if(old?.status_label!==payload.status_label)changed.push(`Status ${old?.status_label||'—'} → ${payload.status_label}`);
    if(old?.status_comment!==payload.status_comment)changed.push('Status comment changed');
    if(old?.assigned_designer_name!==payload.assigned_designer_name)changed.push('Designer changed');
    if(old?.assigned_pasting_name!==payload.assigned_pasting_name)changed.push('Pastingman changed');
     if(old?.assigned_marketing_name!==payload.assigned_marketing_name)changed.push('Marketing Officer changed');
    const {error:he}=await supabase.from('project_updates').insert({project_id:editProjectId,author_id:session.user.id,designer_name:payload.assigned_designer_name,progress:Number(payload.progress||0),status:statusToEnum(payload.status_label),comment:payload.status_comment||''});
    if(he)historyError=he.message;
   }
  }else{
   result=await supabase.from('projects').insert({...payload,status:statusToEnum(payload.status_label)}).select().single();
   if(!result.error){const {error:he}=await supabase.from('project_updates').insert({project_id:result.data.id,author_id:session.user.id,designer_name:payload.assigned_designer_name,progress:Number(payload.progress||0),status:statusToEnum(payload.status_label),comment:payload.status_comment||''});if(he)historyError=he.message}
  }
  if(result.error)setError(result.error.message);
  else{setModal(false);setEditProjectId(null);setForm({project_name:'',client_id:'',project_location:'',work_types:[],client_requirement:'',start_date:'',handover_date:'',assigned_designer_name:'',assigned_pasting_name:'',assigned_marketing_name:'',client_reference_name:'',progress:0,status_label:'Design Running',status_comment:'',priority:'Normal',deadline_date:'',revision_count:0,total_bill:0,advance:0,paid_on_completion:0});await loadData();if(historyError)setError('Project saved, but history entry failed: '+historyError)}
  setSaving(false)
 }
 async function openHistory(p){
  setHistoryProject(p);setHistoryLoading(true);setHistoryRows([]);setHistoryAuthors({});
  const {data,error}=await supabase.from('project_updates').select('*').eq('project_id',p.id).order('created_at',{ascending:false});
  const rows=data||[];setHistoryRows(rows);
  if(error)setError(error.message);
  const authorIds=[...new Set(rows.map(r=>r.author_id).filter(Boolean))];
  if(authorIds.length){
   const {data:profiles}=await supabase.from('profiles').select('id,full_name').in('id',authorIds);
   const names=Object.fromEntries((profiles||[]).filter(x=>x.full_name).map(x=>[x.id,x.full_name]));
   const missing=authorIds.filter(id=>!names[id]);
   if(missing.length){
    const {data:directory}=await supabase.from('employee_directory').select('auth_user_id,full_name').in('auth_user_id',missing);
    (directory||[]).forEach(x=>{if(x.auth_user_id&&x.full_name)names[x.auth_user_id]=x.full_name});
   }
   setHistoryAuthors(names);
  }
  setHistoryLoading(false);
 }

 function editProject(p){setEditProjectId(p.id);setForm({project_name:p.project_name||'',client_id:p.client_id||'',project_location:p.project_location||'',work_types:p.work_types||[],client_requirement:p.client_requirement||'',start_date:p.start_date||'',handover_date:p.handover_date||'',assigned_designer_name:p.assigned_designer_name||'',assigned_pasting_name:p.assigned_pasting_name||'',assigned_marketing_name:p.assigned_marketing_name||'',client_reference_name:p.client_reference_name||'',progress:Number(p.progress||0),status_label:(p.status==='hold'?'Hold':(p.status_label||enumToStatus(p.status)||'Design Running')),status_comment:p.status_comment||'',priority:p.priority||'Normal',deadline_date:p.deadline_date||'',revision_count:Number(p.revision_count||0),total_bill:Number(p.total_bill||0),advance:Number(p.advance||0),paid_on_completion:Number(p.paid_on_completion||0)});setModal(true)}

  async function deleteProject(p){
   if(!isSuperAdmin)return;
   if(!window.confirm(`Permanently delete project "${p.project_name}"? This cannot be undone.`))return;
   setSaving(true);setError('');
   const {error}=await supabase.from('projects').delete().eq('id',p.id);
   if(error)setError('Project delete failed: '+error.message);
   else await loadData();
   setSaving(false);
  }
 async function createClient(ev){ev.preventDefault();if(!can('can_manage_clients')){setError('Permission denied');return}setSaving(true);setError('');const payload={...clientForm};if(editClientId){const {error}=await supabase.from('clients').update(payload).eq('id',editClientId);if(error)setError(error.message);else{setClientModal(false);setEditClientId(null);setClientForm({company_name:'',contact_name:'',designation:'',mobile:'',whatsapp:''});await loadData()}}else{payload.created_by=session.user.id;const {error}=await supabase.from('clients').insert(payload);if(error)setError(error.message);else{setClientModal(false);setClientForm({company_name:'',contact_name:'',designation:'',mobile:'',whatsapp:''});await loadData()}}setSaving(false)}
 async function editClient(c){setEditClientId(c.id);setClientForm({company_name:c.company_name||'',contact_name:c.contact_name||'',designation:c.designation||'',mobile:c.mobile||'',whatsapp:c.whatsapp||''});setClientModal(true)}
 async function deleteClient(c){if(!can('can_manage_clients'))return;if(!window.confirm('Delete client '+c.company_name+'? This cannot be undone.'))return;setSaving(true);setError('');const {error}=await supabase.from('clients').delete().eq('id',c.id);if(error)setError(error.message);else await loadData();setSaving(false)}
 async function createEmployee(ev){
  ev.preventDefault();if(!can('can_manage_employees')){setError('Permission denied');return}setSaving(true);setError('');
  if(editEmployeeId){
   let photoPatch={};
   if(employeePhotoFile){
    const ext=(employeePhotoFile.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
    const path=`${editEmployeeId}/profile.${ext}`;
    const {error:uploadError}=await supabase.storage.from('employee-photos').upload(path,employeePhotoFile,{upsert:true,contentType:employeePhotoFile.type,cacheControl:'3600'});
    if(uploadError){setError('Photo upload failed: '+uploadError.message);setSaving(false);return}
    const {data:publicData}=supabase.storage.from('employee-photos').getPublicUrl(path);
    photoPatch={avatar_url:publicData.publicUrl,avatar_path:path};
   }else if(removeEmployeePhoto){
    const oldPath=employees.find(x=>x.id===editEmployeeId)?.avatar_path;
    if(oldPath){const {error:removeError}=await supabase.storage.from('employee-photos').remove([oldPath]);if(removeError){setError('Could not remove old photo: '+removeError.message);setSaving(false);return}}
    photoPatch={avatar_url:null,avatar_path:null};
   }
   const {error}=await supabase.from('employee_directory').update({full_name:employeeForm.full_name,role:employeeForm.role,phone:employeeForm.phone,whatsapp:employeeForm.whatsapp,...photoPatch}).eq('id',editEmployeeId);
   if(error)setError(error.message);else{setEmployeeModal(false);setEditEmployeeId(null);setEmployeeForm({full_name:'',role:'graphics_designer',phone:'',whatsapp:'',user_id:'',password:''});setEmployeePhotoFile(null);setEmployeePhotoPreview('');setRemoveEmployeePhoto(false);await loadData()}
  }else{
   const {data,error}=await supabase.functions.invoke('create-employee',{body:{full_name:employeeForm.full_name,user_id:employeeForm.user_id,password:employeeForm.password,role:employeeForm.role,phone:employeeForm.phone,whatsapp:employeeForm.whatsapp}});
   if(error)setError(error.message);else if(data?.error)setError(data.error);else{setEmployeeModal(false);setEmployeeForm({full_name:'',role:'graphics_designer',phone:'',whatsapp:'',user_id:'',password:''});setEmployeePhotoFile(null);setEmployeePhotoPreview('');setRemoveEmployeePhoto(false);await loadData()}
  }
  setSaving(false)
 }
 async function editEmployee(e){setEditEmployeeId(e.id);setEmployeeForm({full_name:e.full_name||'',role:e.role||'graphics_designer',phone:e.phone||'',whatsapp:e.whatsapp||'',user_id:'',password:''});setEmployeePhotoFile(null);setEmployeePhotoPreview(e.avatar_url||'');setRemoveEmployeePhoto(false);setEmployeeModal(true)}
 function selectEmployeePhoto(file){if(!file)return;if(!file.type?.startsWith('image/')){setError('Please select an image file.');return}if(file.size>5*1024*1024){setError('Employee photo must be 5 MB or smaller.');return}setError('');setEmployeePhotoFile(file);setEmployeePhotoPreview(URL.createObjectURL(file));setRemoveEmployeePhoto(false)}
 async function deleteEmployee(e){if(!can('can_manage_employees'))return;if(!window.confirm('Delete employee '+e.full_name+' and their login account? This cannot be undone.'))return;setSaving(true);setError('');const {data,error}=await supabase.functions.invoke('delete-employee',{body:{employee_id:e.id}});if(error)setError(error.message);else if(data?.error)setError(data.error);else await loadData();setSaving(false)}
 function openEmployeeVcard(emp){
  if(!can('can_manage_employees'))return;
  setVcardEmployee(emp);setVcardPhotoFile(null);setVcardError('');setVcardForm({employee_id:emp.id,slug:`${String(emp.full_name||'employee').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}-${String(emp.id).slice(0,6)}`,
   first_name:(emp.full_name||'').trim().split(/\s+/)[0]||'',last_name:(emp.full_name||'').trim().split(/\s+/).slice(1).join(' '),designation:(emp.role||'Employee').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase()),department:'',employee_code:`IM-EMP-${String(emp.id).slice(0,6).toUpperCase()}`,avatar_url:emp.avatar_url||'',email:emp.email||'',phone:emp.phone||'',whatsapp:emp.whatsapp||'',blood_group:'',date_of_birth:'',joining_date:'',bio:'',facebook:'',instagram:'',linkedin:'',behance:'',website:'',ceo_signature_url:'',nid_number:'',birth_certificate_number:'',is_published:true});
  supabase.from('employee_public_profiles').select('*').eq('employee_id',emp.id).maybeSingle().then(async ({data,error})=>{if(error){setVcardError(error.message);return}if(data)setVcardForm(v=>({...v,...data}));const {data:privateData, error:privateError}=await supabase.from('employee_private_identity').select('nid_number,birth_certificate_number').eq('employee_id',emp.id).maybeSingle();if(privateError)setVcardError('Public profile loaded. Private identity fields are unavailable until the SQL setup is applied.');else if(privateData)setVcardForm(v=>({...v,...privateData}));});
 }
 async function saveEmployeeVcard(e){
  e.preventDefault();
  if(!vcardEmployee||!can('can_manage_employees'))return;
  setVcardSaving(true);setVcardError('');
  let uploadedAvatarUrl=vcardForm.avatar_url||null;
  if(vcardPhotoFile){
   if(vcardPhotoFile.type!=='image/png'){
    setVcardError('Please upload a transparent-background PNG image.');
    setVcardSaving(false);return;
   }
   // Give every replacement a fresh object path so the browser/CDN cannot keep
   // showing the previously cached image at the old public URL.
   const photoVersion=Date.now();
   const path=`${vcardEmployee.id}/vcard-profile-${photoVersion}.png`;
   const {error:uploadError}=await supabase.storage.from('employee-photos').upload(path,vcardPhotoFile,{upsert:false,contentType:'image/png',cacheControl:'0'});
   if(uploadError){setVcardError('Profile photo upload failed: '+uploadError.message);setVcardSaving(false);return;}
   const {data:publicData}=supabase.storage.from('employee-photos').getPublicUrl(path);
   uploadedAvatarUrl=`${publicData.publicUrl}?v=${photoVersion}`;
  }
  const payload={...vcardForm,employee_id:vcardEmployee.id,avatar_url:uploadedAvatarUrl,date_of_birth:vcardForm.date_of_birth||null,joining_date:vcardForm.joining_date||null,slug:String(vcardForm.slug||'').toLowerCase().replace(/[^a-z0-9-]/g,'-'),updated_at:new Date().toISOString()};
  delete payload.id;delete payload.nid_number;delete payload.birth_certificate_number;
  const privatePayload={employee_id:vcardEmployee.id,nid_number:vcardForm.nid_number||null,birth_certificate_number:vcardForm.birth_certificate_number||null,updated_at:new Date().toISOString()};
  const {error}=await supabase.from('employee_public_profiles').upsert(payload,{onConflict:'employee_id'});
  if(error)setVcardError(error.message);
  else{
   const {error:privateError}=await supabase.from('employee_private_identity').upsert(privatePayload,{onConflict:'employee_id'});
   setVcardForm(v=>({...v,avatar_url:uploadedAvatarUrl}));
   setVcardPhotoFile(null);
   setVcardError(privateError?'Public profile saved, but private identity save failed: '+privateError.message:'Profile saved. Transparent PNG photo and public link are ready. NID / Birth Certificate remain private.');
  }
  setVcardSaving(false);
 }
 const publicProfileUrl=vcardForm.slug?`${window.location.origin}/?employee=${encodeURIComponent(vcardForm.slug)}`:'';
 const filtered=projects.filter(p=>{const matchesQuery=(p.project_name||'').toLowerCase().includes(query.toLowerCase())||(p.project_location||'').toLowerCase().includes(query.toLowerCase());const matchesStatus=projectStatusFilter==='all'||(projectStatusFilter==='in_progress'&&isProjectInProgress(p))||(projectStatusFilter==='on_hold'&&isProjectOnHold(p))||(projectStatusFilter==='completed'&&isProjectCompleted(p))||(projectStatusFilter==='cancelled'&&isProjectCancelled(p));return matchesQuery&&matchesStatus});
 function openProjectStatusFilter(filter){setProjectStatusFilter(filter);setQuery('');setPage('Projects');setMobile(false)}
 const due=projects.reduce((a,p)=>a+Number(p.total_bill||0)-Number(p.advance||0)-Number(p.paid_on_completion||0),0);
 if(loading)return <div className="loading">Innovation Media <span className="spin"/></div>;
 if(!session)return <div className="login-shell"><div className="login-art"><img className="brand-svg" src="/logo-white.png" alt="Innovation Media logo"/><h1>Projects.<br/><em>Managed.</em></h1><p>One workspace for every creative project.</p><div className="art-orbit">INNOVATION<br/>MEDIA</div><small>PROJECT MANAGEMENT SYSTEM</small></div><div className="login-panel"><div className="login-logo"><img className="brand-svg login-brand" src="/logo-color.png" alt="Innovation Media logo"/></div><div className="welcome"><span className="eyebrow">WELCOME BACK</span><h2>Sign in to your workspace</h2><p>Enter your office account to continue.</p></div><form onSubmit={login} className="login-form"><label>Email address</label><input name="email" type="email" placeholder="Office email address" autoComplete="username" required/><label>Password</label><input name="password" type="password" placeholder="Enter password" autoComplete="current-password" required/><label className="login-remember"><input type="checkbox" checked={rememberMe} onChange={e=>setRememberMe(e.target.checked)}/> <span>Remember me on this device</span></label><button className="primary full" disabled={saving}>{saving?'Signing in…':'Sign In'} <ArrowUpRight size={17}/></button>{error&&<div className="error">{error}</div>}</form><div className="login-foot">Secure access · Innovation Media</div><footer className="login-page-footer"><span>© 2026 Innovation Media. All rights reserved.</span><span className="login-footer-links">Privacy Policy · Terms of Service · Support</span></footer></div></div>;
 return <><style>{`
.project-table-wrap{width:100%;max-width:100%;overflow-x:hidden!important;border:1px solid #e2e8f0;border-radius:13px;background:#fff}
.project-table{width:100%!important;min-width:0!important;table-layout:fixed!important;border-collapse:separate;border-spacing:0;background:#fff}
.project-table thead th{position:relative;background:#f3f6fb;color:#52627a;font-size:10.5px;font-weight:800;letter-spacing:.055em;line-height:1.35;text-transform:uppercase;padding:14px 10px!important;border-bottom:1px solid #dfe6f0;white-space:normal!important;vertical-align:middle}
.project-table tbody tr{transition:background .15s ease}
.project-table tbody tr:nth-child(even){background:#fbfcfe}
.project-table tbody tr:hover{background:#f4f8ff}
.project-table tbody td{padding:13px 10px!important;font-size:13px;line-height:1.45;color:#334155;border-bottom:1px solid #edf1f6;white-space:normal!important;overflow-wrap:anywhere;word-break:normal;vertical-align:middle}
.project-table tbody tr:last-child td{border-bottom:0}
.project-table th:nth-child(1),.project-table td:nth-child(1){width:21%}
.project-table th:nth-child(2),.project-table td:nth-child(2){width:14%}
.project-table th:nth-child(3),.project-table td:nth-child(3){width:16%}
.project-table th:nth-child(4),.project-table td:nth-child(4){width:8%}
.project-table th:nth-child(5),.project-table td:nth-child(5){width:14%}
.project-table th:nth-child(6),.project-table td:nth-child(6){width:11%}
.project-table th:nth-child(7),.project-table td:nth-child(7){width:16%}
.project-table td:nth-child(1)>b,.project-table td:nth-child(2)>b{display:block;color:#172b4d;font-size:13.5px;font-weight:750;line-height:1.4;margin-bottom:5px}
.project-table td small{display:block;font-size:11.5px;line-height:1.45;color:#718096;margin-top:4px}
.project-table td:nth-child(1) small:first-of-type{display:flex;align-items:flex-start;gap:4px;color:#64748b}
.project-table td:nth-child(3) .pill{display:inline-flex;align-items:center;max-width:100%;white-space:normal;line-height:1.3;padding:5px 8px;font-size:11px;font-weight:700;border-radius:7px}
.project-table td:nth-child(3) small{color:#64748b}
.project-table td .progress{width:100%;min-width:0;height:7px;border-radius:20px;background:#e8edf5;overflow:hidden}
.project-table td .progress i{display:block;height:100%;border-radius:20px;background:linear-gradient(90deg,#f47b20,#20a875)}
.project-table td:nth-child(4) small{font-weight:700;color:#475569;margin-top:6px}
.project-table td:last-child>div{display:flex;flex-wrap:wrap;align-items:center;gap:6px!important}
.project-table td:last-child button{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:7px 9px!important;border-radius:7px;font-size:11.5px;font-weight:650;white-space:nowrap}
.project-table td:last-child button:hover{border-color:#9bb5dc;background:#f4f8ff}
@media(max-width:1100px){.project-table thead th{padding:11px 7px!important;font-size:9.5px}.project-table tbody td{padding:11px 7px!important;font-size:12px}.project-table td small{font-size:10.5px}.project-table td:nth-child(1)>b,.project-table td:nth-child(2)>b{font-size:12.5px}.project-table td:last-child button{padding:6px 7px!important;font-size:10.5px}}
.project-filter-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 18px}.project-filter-tab{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0;padding:13px 15px;border:1px solid #e2e8f0;border-radius:11px;background:#fff;color:#475569;font-size:12px;font-weight:750;cursor:pointer;transition:all .15s ease}.project-filter-tab:hover{border-color:#f4a261;background:#fffaf5}.project-filter-tab.active{border-color:#f47b20;background:#fff4e9;color:#c45b0b;box-shadow:0 0 0 2px #f47b2012}.project-filter-tab .filter-count{display:inline-grid;place-items:center;min-width:27px;height:25px;padding:0 7px;border-radius:7px;background:#f1f5f9;color:#475569;font-size:11px;font-weight:800}.project-filter-tab.active .filter-count{background:#f47b20;color:#fff}.project-filter-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media(max-width:700px){.project-filter-tabs{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:14px}.project-filter-tab{padding:11px 10px;font-size:11px}}.page-head{display:flex;justify-content:space-between;align-items:center;gap:20px}.dashboard-clock{min-width:220px;text-align:right;padding:14px 18px;border:1px solid #e5eaf2;border-radius:14px;background:linear-gradient(135deg,#fff 0%,#f7f9fc 100%);box-shadow:0 5px 18px rgba(20,43,85,.05)}.clock-time{font-size:27px;line-height:1.2;font-weight:750;letter-spacing:-.7px;color:#142b55;font-variant-numeric:tabular-nums}.clock-day{margin-top:5px;font-size:13px;font-weight:700;color:#f97316}.clock-date,.clock-zone{margin-top:3px;font-size:11px;color:#718096}@media(max-width:700px){.page-head{align-items:flex-start;flex-wrap:wrap}.dashboard-clock{width:100%;text-align:left;min-width:0}.clock-time{font-size:24px}}
/* Responsive Project List cards: mobile only; desktop table remains intact */
@media (max-width:700px){
  .project-table-wrap{overflow:visible!important;border:0!important;background:transparent!important;border-radius:0!important}
  .project-table{display:block!important;width:100%!important;min-width:0!important;table-layout:auto!important;border:0!important;border-spacing:0!important;background:transparent!important}
  .project-table thead{display:none!important}
  .project-table tbody{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:12px!important;width:100%!important}
  .project-table tbody tr{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:0 14px!important;width:100%!important;padding:12px 14px!important;border:1px solid #e2e8f0!important;border-radius:14px!important;background:#fff!important;box-shadow:0 5px 18px rgba(20,43,85,.06)!important;min-width:0!important}
  .project-table tbody td{display:block!important;width:auto!important;min-width:0!important;padding:10px 0!important;border:0!important;border-bottom:1px solid #edf1f6!important;font-size:12px!important;line-height:1.5!important;overflow-wrap:anywhere!important;word-break:normal!important;background:transparent!important}
  .project-table tbody td:before{display:block!important;margin-bottom:5px!important;color:#94a3b8!important;font-size:9px!important;line-height:1.2!important;font-weight:800!important;letter-spacing:.07em!important;content:""}
  .project-table tbody td:nth-child(1){grid-column:1/-1!important;padding-top:4px!important}
  .project-table tbody td:nth-child(1):before{content:"PROJECT"}
  .project-table tbody td:nth-child(2){grid-column:1/-1!important}
  .project-table tbody td:nth-child(2):before{content:"CLIENT / CONTACT"}
  .project-table tbody td:nth-child(3):before{content:"STATUS"}
  .project-table tbody td:nth-child(4):before{content:"PROGRESS"}
  .project-table tbody td:nth-child(5):before{content:"DEADLINE / HANDOVER"}
  .project-table tbody td:nth-child(6):before{content:"PRIORITY / REVISIONS"}
  .project-table tbody td:nth-child(7){grid-column:1/-1!important;border-bottom:0!important;padding-bottom:2px!important}
  .project-table tbody td:nth-child(7):before{content:"ACTIONS"}
  .project-table tbody td:nth-child(1)>b{font-size:16px!important;line-height:1.35!important;color:#172b4d!important}
  .project-table tbody td:nth-child(2)>div{align-items:center!important}
  .project-table tbody td:nth-child(3) .pill{max-width:100%!important}
  .project-table tbody td:last-child>div{display:flex!important;flex-wrap:wrap!important;gap:7px!important}
  .project-table tbody td:last-child button{min-height:38px!important;padding:8px 11px!important;font-size:11px!important}
  .project-table tbody td small{font-size:11px!important;line-height:1.45!important;overflow-wrap:anywhere!important}
  .project-list-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin:2px 0 15px;padding-bottom:13px;border-bottom:1px solid #edf1f6}
  .project-list-heading h3{margin:0;color:#172b4d;font-size:16px;font-weight:800}
  .project-list-heading p{margin:4px 0 0;color:#8290a6;font-size:11px;line-height:1.45}
  .project-list-count{flex:0 0 auto;padding:6px 9px;border-radius:8px;background:#eef4ff;color:#315fa8;font-size:11px;font-weight:800}
  .project-filter-tabs{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important;margin-bottom:13px!important}
  .project-filter-tab{min-height:44px;padding:9px 10px!important;border-radius:10px!important}
  .toolbar{display:flex!important;flex-direction:column!important;gap:9px!important;margin-bottom:13px!important}
  .toolbar .search{max-width:none!important;width:100%!important;min-height:44px!important}
  .toolbar>div:last-child{width:100%!important}
  .toolbar>div:last-child button{width:100%!important;justify-content:center!important;min-height:42px!important}
}
@media(max-width:380px){.project-table tbody tr{padding:10px!important;gap:0 10px!important}.project-table tbody td{font-size:11px!important}.project-table tbody td:last-child button{flex:1 1 auto}.project-list-heading h3{font-size:15px}}

.login-remember{display:flex;align-items:center;gap:9px;margin:10px 0 14px;font-size:13px;color:#53627a;cursor:pointer}.login-remember input{width:16px;height:16px;accent-color:#f97316}
/* Refined motion, responsive workspace layout and accessible reduced-motion support */
.app{min-height:100vh;display:flex;align-items:stretch}
.app .main{min-width:0;min-height:100vh;display:flex;flex:1;flex-direction:column}
.app .content{flex:1 0 auto;animation:imPageEnter .28s ease both}
.app>aside.sidebar{transition:width .24s ease,transform .24s ease}
.app button,.app a,.app input,.app select,.app textarea{transition:background-color .18s ease,border-color .18s ease,color .18s ease,box-shadow .18s ease,transform .18s ease}
.app .nav-item:hover,.app .primary:hover,.app .outline:hover{transform:translateY(-1px)}
.app .panel,.app .stat,.app .im-employee-card,.app .im-task-card,.app .im-profile-card,.app .im-weekstrip,.app .im-workspace-view{animation:imCardEnter .32s ease both}
.app .im-employee-card:hover,.app .im-task-card:hover{transform:translateY(-3px);box-shadow:0 14px 32px rgba(20,43,85,.10)}
.app .employee-list-avatar,.app .im-employee-card .employee-list-avatar,.app .top-profile-avatar{width:44px;height:44px;aspect-ratio:1/1;flex:0 0 44px;overflow:hidden;border-radius:50%}
.app .employee-list-avatar img,.app .im-employee-card .employee-list-avatar img,.app .top-profile-avatar img{display:block;width:100%;height:100%;aspect-ratio:1/1;object-fit:cover;object-position:center;border-radius:50%}
.app .dashboard-overview-row{display:grid;grid-template-columns:minmax(240px,.9fr) minmax(420px,1.35fr);gap:16px;align-items:stretch;margin-bottom:20px}
.app .dashboard-overview-row>.page-head,.app .dashboard-overview-row>.im-weekstrip{height:100%;min-width:0;margin:0}
.app .dashboard-overview-row .dashboard-welcome-card{display:flex;align-items:center}
.app .more-nav-items{max-height:min(48vh,420px);overflow-y:auto;overscroll-behavior:contain;padding:2px 0 6px}
.app .more-nav-toggle{justify-content:flex-start}
.app footer{position:static;inset:auto;margin-top:auto;flex-shrink:0;padding:18px 24px;text-align:center}
@keyframes imPageEnter{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}
@keyframes imCardEnter{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}

@keyframes imPageEnter{
 from{opacity:0;transform:translateY(12px) scale(.995);filter:blur(1.5px)}
 to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}
}
@keyframes imCardEnter{
 from{opacity:0;transform:translateY(12px) scale(.985);filter:blur(1px)}
 to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}
}
@keyframes imOverlayEnter{from{opacity:0}to{opacity:1}}
@keyframes imModalEnter{from{opacity:0;transform:translateY(16px) scale(.975)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes imDrawerEnter{from{opacity:0;transform:translateX(34px) scale(.99)}to{opacity:1;transform:translateX(0) scale(1)}}
@keyframes imNavEnter{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}
@keyframes imToastEnter{from{opacity:0;transform:translateX(24px) scale(.98)}to{opacity:1;transform:translateX(0) scale(1)}}
@keyframes imProgressReveal{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes imChartEnter{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}

@keyframes imGaugeArcDraw{from{stroke-dasharray:1;stroke-dashoffset:1}to{stroke-dasharray:1;stroke-dashoffset:0}}
@keyframes imGaugeCenterReveal{0%{opacity:0;transform:translate(-50%,-42%) scale(.82)}70%{opacity:1;transform:translate(-50%,-52%) scale(1.05)}100%{opacity:1;transform:translate(-50%,-50%) scale(1)}}
@keyframes imTimelineLineDraw{from{stroke-dasharray:1;stroke-dashoffset:1}to{stroke-dasharray:1;stroke-dashoffset:0}}
@keyframes imTimelineAreaReveal{from{opacity:0}to{opacity:1}}
@keyframes imTimelinePointReveal{0%{opacity:0;transform:scale(.25)}75%{opacity:1;transform:scale(1.22)}100%{opacity:1;transform:scale(1)}}
@keyframes imTimelineCardReveal{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}
.app .content .project-donut-gauge .gauge-segment{
 stroke-dasharray:1;stroke-dashoffset:1;
 animation:imGaugeArcDraw 1.25s cubic-bezier(.45,0,.2,1) var(--gauge-delay,180ms) both;
}
.app .content .project-donut-gauge .gauge-center-motion{
 animation:imGaugeCenterReveal .62s cubic-bezier(.2,.8,.25,1) 1.05s both;
}
.app .content .timeline-chart .timeline-area-draw{
 opacity:0;animation:imTimelineAreaReveal .85s ease .45s both;
}
.app .content .timeline-chart .timeline-line-draw{
 stroke-dasharray:1;stroke-dashoffset:1;
 animation:imTimelineLineDraw 1.55s cubic-bezier(.45,0,.2,1) .18s both;
}
.app .content .timeline-chart .timeline-line-end{animation-delay:.38s}
.app .content .timeline-chart .timeline-point-motion{
 opacity:0;transform-box:fill-box;transform-origin:center;
 animation:imTimelinePointReveal .38s cubic-bezier(.2,.8,.25,1) var(--point-delay,700ms) both;
}
.app .content .timeline-project-strip .timeline-project-card-motion{
 opacity:0;animation:imTimelineCardReveal .38s ease var(--card-delay,1s) both;
}
@media(prefers-reduced-motion:reduce){
 .app .content .project-donut-gauge .gauge-segment,
 .app .content .project-donut-gauge .gauge-center-motion,
 .app .content .timeline-chart .timeline-area-draw,
 .app .content .timeline-chart .timeline-line-draw,
 .app .content .timeline-chart .timeline-point-motion,
 .app .content .timeline-project-strip .timeline-project-card-motion{
  animation:none!important;opacity:1!important;stroke-dashoffset:0!important;transform:none!important;
 }
}


/* Page-level motion: the content area re-enters on navigation; the shell stays still. */
.app .content{animation:imPageEnter .44s cubic-bezier(.2,.75,.25,1) both}
.app .content>.page-head,
.app .content>.dashboard-overview-row,
.app .content>.dashboard-v2,
.app .content>section,
.app .content>.billing-page,
.app .content>.performance-page,
.app .content>.im-workspace-view{
 animation:imPageEnter .46s cubic-bezier(.2,.75,.25,1) both;
}

/* Staggered dashboard cards and analytics panels. */
.app .content .dashboard-v2>.stats>*,
.app .content .dashboard-v2 .dashboard-analytics-grid>*,
.app .content .dashboard-v2 .dashboard-lower-grid>*{
 animation:imCardEnter .48s cubic-bezier(.2,.75,.25,1) both;
}
.app .content .dashboard-v2>.stats>*:nth-child(1){animation-delay:40ms}
.app .content .dashboard-v2>.stats>*:nth-child(2){animation-delay:90ms}
.app .content .dashboard-v2>.stats>*:nth-child(3){animation-delay:140ms}
.app .content .dashboard-v2>.stats>*:nth-child(4){animation-delay:190ms}
.app .content .dashboard-v2>.stats>*:nth-child(5){animation-delay:240ms}
.app .content .dashboard-v2>.stats>*:nth-child(6){animation-delay:290ms}
.app .content .dashboard-v2 .dashboard-analytics-grid>*:nth-child(1){animation-delay:150ms}
.app .content .dashboard-v2 .dashboard-analytics-grid>*:nth-child(2){animation-delay:220ms}
.app .content .dashboard-v2 .dashboard-lower-grid>*:nth-child(1){animation-delay:230ms}
.app .content .dashboard-v2 .dashboard-lower-grid>*:nth-child(2){animation-delay:300ms}

/* Stagger cards and rows on the other workspace pages. */
.app .content .im-project-cards>*,
.app .content .im-employee-cards>*,
.app .content .client-grid>*,
.app .content .employee-list>*,
.app .content .im-kanban>*,
.app .content .im-workspace-view>*{
 animation:imCardEnter .44s cubic-bezier(.2,.75,.25,1) both;
}
.app .content .im-project-cards>*:nth-child(1),
.app .content .im-employee-cards>*:nth-child(1),
.app .content .client-grid>*:nth-child(1),
.app .content .employee-list>*:nth-child(1),
.app .content .im-kanban>*:nth-child(1){animation-delay:40ms}
.app .content .im-project-cards>*:nth-child(2),
.app .content .im-employee-cards>*:nth-child(2),
.app .content .client-grid>*:nth-child(2),
.app .content .employee-list>*:nth-child(2),
.app .content .im-kanban>*:nth-child(2){animation-delay:90ms}
.app .content .im-project-cards>*:nth-child(3),
.app .content .im-employee-cards>*:nth-child(3),
.app .content .client-grid>*:nth-child(3),
.app .content .employee-list>*:nth-child(3),
.app .content .im-kanban>*:nth-child(3){animation-delay:140ms}
.app .content .im-project-cards>*:nth-child(4),
.app .content .im-employee-cards>*:nth-child(4),
.app .content .client-grid>*:nth-child(4),
.app .content .employee-list>*:nth-child(4),
.app .content .im-kanban>*:nth-child(4){animation-delay:190ms}
.app .content .im-project-cards>*:nth-child(5),
.app .content .im-employee-cards>*:nth-child(5),
.app .content .client-grid>*:nth-child(5),
.app .content .employee-list>*:nth-child(5),
.app .content .im-kanban>*:nth-child(5){animation-delay:240ms}
.app .content .im-project-cards>*:nth-child(6),
.app .content .im-employee-cards>*:nth-child(6),
.app .content .client-grid>*:nth-child(6),
.app .content .employee-list>*:nth-child(6),
.app .content .im-kanban>*:nth-child(6){animation-delay:290ms}

/* Chart and progress motion. */
.app .content .project-donut-gauge,
.app .content .timeline-chart,
.app .content .performance-page svg,
.app .content .im-workload-spark{
 animation:imChartEnter .7s cubic-bezier(.2,.75,.25,1) both;
}
.app .content .overview-report-track i,
.app .content .progress i,
.app .content .im-progress-line i,
.app .content .progress-track i{
 transform-origin:left center;
 animation:imProgressReveal .9s cubic-bezier(.2,.75,.25,1) both;
}

/* Menus, dialogs and notifications. */
.app .sidebar .sidebar-group-items>*{animation:imNavEnter .22s ease both}
.app .sidebar .sidebar-group-items>*:nth-child(2){animation-delay:35ms}
.app .modal-back,.app .im-modal-back{animation:imOverlayEnter .2s ease both}
.app .modal-back .modal{animation:imModalEnter .28s cubic-bezier(.2,.75,.25,1) both}
.app .im-modal-back .im-modal{animation:imDrawerEnter .34s cubic-bezier(.2,.75,.25,1) both}
.app .notification-toast-motion{animation:imToastEnter .34s cubic-bezier(.2,.75,.25,1) both}

/* Login entrance; footer position and layout remain untouched. */
.login-art{animation:imLoginLeft .58s cubic-bezier(.2,.75,.25,1) both}
.login-panel{animation:imLoginRight .58s cubic-bezier(.2,.75,.25,1) both}
@keyframes imLoginLeft{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:translateX(0)}}
@keyframes imLoginRight{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:translateX(0)}}

@media(prefers-reduced-motion:reduce){
 .app .content,.app .content>*,.app .content *,.app .sidebar-group-items>*,
 .app .modal-back,.app .modal-back .modal,.app .im-modal-back,.app .im-modal-back .im-modal,
 .app .notification-toast-motion,.login-art,.login-panel{
  animation-duration:.01ms!important;animation-delay:0ms!important;animation-iteration-count:1!important;
 }
}

@media(max-width:1050px){.app .dashboard-overview-row{grid-template-columns:1fr 1.2fr}}
@media(max-width:760px){.app .dashboard-overview-row{grid-template-columns:1fr}.app .dashboard-overview-row>.page-head,.app .dashboard-overview-row>.im-weekstrip{width:100%}.app footer{padding:14px 12px;font-size:11px}}
@media(prefers-reduced-motion:reduce){.app *,.app *::before,.app *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}}
`} </style><div className={`app ${sidebarCollapsed ? "sidebar-collapsed" : ""} ${darkMode ? "theme-dark" : ""}`}><aside className={`sidebar ${mobile?'open':''}`}><div className="logo"><img className="brand-svg sidebar-brand" src="/logo-white.png" alt="Innovation Media logo"/><img className="sidebar-mark" src="/favicon.png" alt="Innovation Media"/><button className="sidebar-collapse-btn" onClick={()=>setSidebarCollapsed(v=>!v)} title={sidebarCollapsed?"Expand sidebar":"Collapse sidebar"}>{sidebarCollapsed?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button><button className="close-nav" onClick={()=>setMobile(false)}><X/></button></div><div className="nav-label">WORKSPACE</div>
<div className="sidebar-nav">
  {[
    ['Dashboard',LayoutDashboard],['Projects',FolderKanban],['Tasks',ClipboardList],['Calendar',CalendarDays]
  ].map(([name,Icon])=><button key={name} title={sidebarCollapsed?name:undefined} className={`nav-item ${page===name?'active':''}`} onClick={()=>{setPage(name);setMobile(false)}}><Icon size={18}/><span>{name}</span>{name==='Projects'&&<span className="nav-count">{projects.length}</span>}</button>)}
  <div className="sidebar-section-label">MANAGEMENT</div>
  {[
    ['Clients',ContactRound,'can_manage_clients'],['Billing',ReceiptText,'billing'],['Reports',ChartNoAxesCombined,'can_view_reports'],['Performance',Gauge,'can_view_reports']
  ].filter(([name,Icon,perm])=>name==='Billing'?(can('can_view_payments')||can('can_update_payments')||can('can_manage_billing')):can(perm)).map(([name,Icon])=><button key={name} title={sidebarCollapsed?(name==='Billing'?'Quotation / Invoice':name):undefined} className={`nav-item ${page===(name==='Billing'?'Billing':name)?'active':''}`} onClick={()=>{setPage(name==='Billing'?'Billing':name);setMobile(false)}}><Icon size={18}/><span>{name==='Billing'?'Quotation / Invoice':name}</span></button>)}
  <div className="sidebar-section-label team-section-label">TEAM &amp; SETTINGS</div>
  <button className={`nav-item sidebar-group-toggle ${sidebarOpenGroup==='team'?'group-open':''} ${['Employees','Notifications'].includes(page)?'group-current':''}`} aria-expanded={sidebarOpenGroup==='team'} onClick={()=>setSidebarOpenGroup(v=>v==='team'?'':'team')} title={sidebarCollapsed?'Team Management':undefined}><UsersRound size={18}/><span>Team Management</span><ChevronDown className="group-chevron" size={15}/></button>
  {sidebarOpenGroup==='team'&&!sidebarCollapsed&&<div className="sidebar-group-items">
    {can('can_manage_employees')&&<button className={`nav-item sub-nav-item ${page==='Employees'?'active':''}`} onClick={()=>{setPage('Employees');setMobile(false)}}><UserRound size={16}/><span>Employees</span></button>}
    <button className={`nav-item sub-nav-item ${page==='Notifications'?'active':''}`} onClick={()=>{setPage('Notifications');setMobile(false)}}><BellRing size={16}/><span>Notifications</span>{notifications.filter(n=>!n.is_read).length>0&&<span className="nav-count">{notifications.filter(n=>!n.is_read).length>99?'99+':notifications.filter(n=>!n.is_read).length}</span>}</button>
  </div>}
  <button className={`nav-item sidebar-group-toggle ${sidebarOpenGroup==='settings'?'group-open':''} ${['My Settings','Settings'].includes(page)?'group-current':''}`} aria-expanded={sidebarOpenGroup==='settings'} onClick={()=>setSidebarOpenGroup(v=>v==='settings'?'':'settings')} title={sidebarCollapsed?'Settings':undefined}><Settings size={18}/><span>Settings</span><ChevronDown className="group-chevron" size={15}/></button>
  {sidebarOpenGroup==='settings'&&!sidebarCollapsed&&<div className="sidebar-group-items">
    <button className={`nav-item sub-nav-item ${page==='My Settings'?'active':''}`} onClick={()=>{setPage('My Settings');setMobile(false)}}><UserCog size={16}/><span>My Profile &amp; Settings</span></button>
    {isSuperAdmin&&<button className={`nav-item sub-nav-item ${page==='Settings'?'active':''}`} onClick={()=>{setPage('Settings');setMobile(false);loadRoleMatrix()}}><ShieldCheck size={16}/><span>Role Permissions</span></button>}
  </div>}
</div>
<div className="sidebar-bottom">
  <div className="online"><span/><Database size={13}/> ONLINE DATABASE</div><div className="profile-mini"><div className="top-profile"><div className="top-profile-avatar">{currentEmployee?.avatar_url?<img src={currentEmployee.avatar_url} alt={`${userName||'User'} profile`}/>:<span>{(userName||session.user.email||'U').trim().charAt(0).toUpperCase()}</span>}</div><div className="top-profile-copy"><b>{userName||session.user.email?.split('@')[0]||'User'}</b><small>{getRoleLabel(userRole,isSuperAdmin)}</small></div></div><button onClick={logout} title="Logout"><LogOut size={17}/></button></div></div></aside><main className="main"><header className="topbar"><button className="menu-btn" onClick={()=>setMobile(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{page}</b></div><div className="top-actions"><button className="outline theme-toggle" onClick={()=>setDarkMode(v=>!v)} title="Toggle theme">{darkMode?<Sun size={17}/>:<Moon size={17}/>}</button><button className="outline" onClick={()=>setPage('Notifications')} title="Notifications" style={{position:'relative',padding:8}}><Bell size={18}/>{notifications.filter(n=>!n.is_read).length>0&&<span style={{position:'absolute',top:-5,right:-5,minWidth:18,height:18,padding:'0 4px',borderRadius:12,background:'#dc2626',color:'#fff',fontSize:10,fontWeight:800,display:'grid',placeItems:'center'}}>{notifications.filter(n=>!n.is_read).length>99?'99+':notifications.filter(n=>!n.is_read).length}</span>}</button><span className="live"><i/> Live Sync</span><div className="top-profile topbar-profile"><div className="top-profile-avatar">{currentEmployee?.avatar_url?<img src={currentEmployee.avatar_url} alt={`${userName||'User'} profile`}/>:<span>{(userName||session.user.email||'U').trim().charAt(0).toUpperCase()}</span>}</div><div className="top-profile-copy"><b>{userName||session.user.email?.split('@')[0]||'User'}</b><small>{getRoleLabel(userRole,isSuperAdmin)}</small></div></div></div></header><div className="content" key={page}>{page==='Dashboard'?<div className="dashboard-overview-row"><div className={`page-head ${page==='Dashboard'?'dashboard-welcome-card':''}`}><div>{page==='Dashboard'&&<h1>{`${getGreeting(clockNow)}, ${userName||'User'} 👋`}</h1>}<p>{page==='Dashboard'?`${getRoleLabel(userRole,isSuperAdmin)} · ${getRoleGreeting(userRole,isSuperAdmin)}`:(page==='Projects'||page==='Settings')?'':`Manage your ${page.toLowerCase()} in one place.`}</p></div>{page==='Projects'&&can('can_edit_projects')&&<button className="primary" onClick={()=>{setEditProjectId(null);setForm({project_name:'',client_id:'',project_location:'',work_types:[],client_requirement:'',start_date:'',handover_date:'',assigned_designer_name:'',assigned_pasting_name:'',assigned_marketing_name:'',client_reference_name:'',progress:0,status_label:'Design Running',status_comment:'',priority:'Normal',deadline_date:'',revision_count:0,total_bill:0,advance:0,paid_on_completion:0});setModal(true)}}><Plus size={18}/> New Project</button>}</div><WeekStrip events={calendarEvents}/></div>:!['Tasks','Calendar','My Settings'].includes(page)&&<div className={`page-head ${page==='Dashboard'?'dashboard-welcome-card':''}`}><div>{page==='Dashboard'&&<h1>{`${getGreeting(clockNow)}, ${userName||'User'} 👋`}</h1>}<p>{page==='Dashboard'?`${getRoleLabel(userRole,isSuperAdmin)} · ${getRoleGreeting(userRole,isSuperAdmin)}`:(page==='Projects'||page==='Settings')?'':`Manage your ${page.toLowerCase()} in one place.`}</p></div>{page==='Projects'&&can('can_edit_projects')&&<button className="primary" onClick={()=>{setEditProjectId(null);setForm({project_name:'',client_id:'',project_location:'',work_types:[],client_requirement:'',start_date:'',handover_date:'',assigned_designer_name:'',assigned_pasting_name:'',assigned_marketing_name:'',client_reference_name:'',progress:0,status_label:'Design Running',status_comment:'',priority:'Normal',deadline_date:'',revision_count:0,total_bill:0,advance:0,paid_on_completion:0});setModal(true)}}><Plus size={18}/> New Project</button>}</div>}
 {page==='Tasks'&&<TasksView supabase={supabase} projects={projects} employees={employees} currentEmployee={currentEmployee} userId={session.user.id} canManage={isSuperAdmin||userRole==='boss'||can('can_manage_employees')}/>}
 {page==='Calendar'&&<CalendarView supabase={supabase} projects={projects} employees={employees} currentEmployee={currentEmployee} currentUserName={userName} currentUserEmail={session.user.email} userId={session.user.id} canManage={isSuperAdmin||userRole==='boss'||can('can_manage_employees')} events={calendarEvents} setEvents={setCalendarEvents}/>}
 {page==='My Settings'&&<ProfileSettingsView supabase={supabase} userId={session.user.id} userEmail={session.user.email} employee={currentEmployee} onSaved={name=>{setUserName(name);loadData()}}/>}
 {error&&<div className="error banner">{error}</div>}
 {page==='Dashboard'&&(()=>{const running=projects.filter(isProjectInProgress).length;const hold=projects.filter(isProjectOnHold).length;const completed=projects.filter(isProjectCompleted).length;const cancelled=projects.filter(p=>String(p.status||p.status_label||'').toLowerCase().includes('cancel')).length;const total=Math.max(projects.length,1);const active=projects.filter(isProjectRunningOrHold);const avgProgress=active.length?Math.round(active.reduce((a,p)=>a+Number(p.progress||0),0)/active.length):0;const runningProjects=projects.filter(isProjectInProgress).sort((a,b)=>{const da=new Date(a.deadline_date||a.handover_date||'9999-12-31').getTime();const db=new Date(b.deadline_date||b.handover_date||'9999-12-31').getTime();return da-db}).slice(0,7);return <div className="dashboard-v2">
<div className="stats dashboard-stats" style={{gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))"}}><Stat icon={FolderKanban} label="Total Projects" value={projects.length} note="Across all clients" color="blue" onClick={()=>openProjectStatusFilter('all')}/><Stat icon={Clock3} label="Running Projects" value={running} note="Active work" color="orange" onClick={()=>openProjectStatusFilter('in_progress')}/><Stat icon={CheckCircle2} label="Completed" value={completed} note="Handover done" color="green" onClick={()=>openProjectStatusFilter('completed')}/><Stat icon={AlertCircle} label="On Hold" value={hold} note="Temporarily paused" color="navy" onClick={()=>openProjectStatusFilter('on_hold')}/><Stat icon={X} label="Cancelled" value={cancelled} note="Cancelled records" color="purple" onClick={()=>openProjectStatusFilter('cancelled')}/></div>
<div className="dashboard-analytics-grid">
<section className="panel analytics-panel"><div className="panel-head"><div><h3>Project Overview</h3><p>Current project status distribution</p></div><span className="analytics-chip">{projects.length} Projects</span></div><div className="donut-layout"><div className="project-donut project-donut-gauge"><svg viewBox="0 0 200 112" role="img" aria-label="Project completion gauge" preserveAspectRatio="xMidYMid meet"><path className="gauge-track" d="M 20 100 A 80 80 0 0 1 180 100" pathLength="1" fill="none" stroke="#e8edf3" strokeWidth="25" strokeLinecap="round"/>{[{label:'Running',count:running,color:'#173a72'},{label:'Completed',count:completed,color:'#20a875'},{label:'On Hold',count:hold,color:'#f47b20'},{label:'Cancelled',count:cancelled,color:'#e45b5b'}].map((seg,index,all)=>{const before=all.slice(0,index).reduce((sum,item)=>sum+item.count,0);const start=before/total;const end=(before+seg.count)/total;if(seg.count<=0)return null;const a1=Math.PI*(1-start);const a2=Math.PI*(1-end);const r=80;const x1=100+r*Math.cos(a1);const y1=100-r*Math.sin(a1);const x2=100+r*Math.cos(a2);const y2=100-r*Math.sin(a2);return <path key={seg.label} className="gauge-segment" pathLength="1" style={{"--gauge-delay":`${index*170+180}ms`}} d={`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`} fill="none" stroke={seg.color} strokeWidth="25" strokeLinecap="round"/>})}</svg><div className="donut-center gauge-center-motion"><b>{Math.round(completed/total*100)}%</b><small>Project Completed</small></div></div><div className="donut-legend"><div><i className="legend-run"/><span>Running</span><b>{running}</b><small>{Math.round(running/total*100)}%</small></div><div><i className="legend-done"/><span>Completed</span><b>{completed}</b><small>{Math.round(completed/total*100)}%</small></div><div><i className="legend-hold"/><span>On Hold</span><b>{hold}</b><small>{Math.round(hold/total*100)}%</small></div><div><i className="legend-cancel"/><span>Cancelled</span><b>{cancelled}</b><small>{Math.round(cancelled/total*100)}%</small></div></div></div><div className="overview-mini-report"><div className="overview-mini-heading"><b>Status Report</b><span>{projects.length} total projects</span></div>{[{label:'Running',count:running,color:'run'},{label:'Completed',count:completed,color:'done'},{label:'On Hold',count:hold,color:'hold'},{label:'Cancelled',count:cancelled,color:'cancel'}].map(item=><div className="overview-report-row" key={item.label}><div className="overview-report-label"><span className={`overview-report-dot ${item.color}`}/><span>{item.label}</span><b>{item.count}</b><small>{Math.round(item.count/total*100)}%</small></div><div className="overview-report-track"><i className={item.color} style={{width:`${item.count/total*100}%`}}/></div></div>)}</div></section>
<section className="panel analytics-panel project-timeline-panel"><div className="panel-head"><div><h3>Project Timeline & Urgency</h3><p>Start date vs deadline / handover for running projects</p></div><span className="analytics-chip">Top {runningProjects.length} Running</span></div><ProjectTimelineChart rows={runningProjects} now={clockNow}/></section>
</div>
<div className="dashboard-lower-grid"><section className="panel active-employee-panel compact-workload"><div className="panel-head"><div><h3>Team Workload</h3><p>Current assigned project workload</p></div><button className="text-btn" onClick={()=>setPage('Employees')}>View All Members <ArrowUpRight size={14}/></button></div><div className="compact-workload-list">{employees.slice(0,8).map(emp=>{const assigned=p=>p.assigned_designer_name===emp.full_name||p.assigned_pasting_name===emp.full_name||p.assigned_marketing_name===emp.full_name;const count=projects.filter(p=>assigned(p)&&isProjectRunningOrHold(p)).length;return <div className="compact-workload-row" key={emp.id}><div className="compact-employee"><span className="compact-avatar">{emp.avatar_url?<img src={emp.avatar_url} alt={`${emp.full_name} profile`}/>:<span>{(emp.full_name||'U')[0]}</span>}</span><span><b>{emp.full_name}</b><small>{emp.role?.replaceAll('_',' ')}</small></span></div><div className="workload-total"><b>{count}</b><small>PROJECTS</small></div></div>})}{!employees.length&&<div className="activity-empty">No employees found</div>}</div></section>
<section className="panel active-projects-panel"><div className="panel-head"><div><h3>Active Projects</h3><p>Latest work in your workspace</p></div><button className="text-btn" onClick={()=>setPage('Projects')}>View All <ArrowUpRight size={15}/></button></div>{can('can_view_projects')&&<RecentProjectCards rows={runningProjects} onEdit={can('can_edit_projects')?editProject:null} onHistory={openHistory}/>}</section></div>
</div>})()}
 {page==='Projects'&&can('can_view_projects')&&<section className="panel"><div className="project-list-heading"><h3>Project List</h3></div><div className="project-filter-tabs" role="group" aria-label="Filter projects by status"><button type="button" className={`project-filter-tab ${projectStatusFilter==='all'?'active':''}`} aria-pressed={projectStatusFilter==='all'} onClick={()=>setProjectStatusFilter('all')}><span className="project-filter-label">All Projects</span><span className="filter-count">{projects.length}</span></button><button type="button" className={`project-filter-tab ${projectStatusFilter==='in_progress'?'active':''}`} aria-pressed={projectStatusFilter==='in_progress'} onClick={()=>setProjectStatusFilter('in_progress')}><span className="project-filter-label">In Progress</span><span className="filter-count">{projects.filter(isProjectInProgress).length}</span></button><button type="button" className={`project-filter-tab ${projectStatusFilter==='on_hold'?'active':''}`} aria-pressed={projectStatusFilter==='on_hold'} onClick={()=>setProjectStatusFilter('on_hold')}><span className="project-filter-label">On Hold</span><span className="filter-count">{projects.filter(isProjectOnHold).length}</span></button><button type="button" className={`project-filter-tab ${projectStatusFilter==='completed'?'active':''}`} aria-pressed={projectStatusFilter==='completed'} onClick={()=>setProjectStatusFilter('completed')}><span className="project-filter-label">Completed</span><span className="filter-count">{projects.filter(isProjectCompleted).length}</span></button><button type="button" className={`project-filter-tab ${projectStatusFilter==='cancelled'?'active':''}`} aria-pressed={projectStatusFilter==='cancelled'} onClick={()=>setProjectStatusFilter('cancelled')}><span className="project-filter-label">Cancelled</span><span className="filter-count">{projects.filter(isProjectCancelled).length}</span></button></div><div className="toolbar"><div className="search"><Search size={17}/><input placeholder="Search project or location…" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="im-toolbar-actions"><div className="im-view-toggle"><button className={projectView==='cards'?'active':''} onClick={()=>setProjectView('cards')}><Grid2X2 size={15}/> Cards</button><button className={projectView==='table'?'active':''} onClick={()=>setProjectView('table')}><List size={15}/> Table</button></div><button className="outline" onClick={loadData}><RefreshCw size={16}/> Refresh</button></div></div>{projectStatusFilter!=='all'&&<div className="notice" style={{marginBottom:14,marginTop:0}}>Showing {projectStatusFilter==='in_progress'?'Running':projectStatusFilter==='on_hold'?'On Hold':projectStatusFilter==='completed'?'Completed':'Cancelled'} projects only · {filtered.length} project(s)</div>}{projectView==='table'?<ProjectTable rows={filtered} empty={projectStatusFilter==='all'?'No projects yet. Click New Project to add one.':'No projects found in this category.'} onEdit={can('can_edit_projects')?editProject:null} onHistory={openHistory} onDelete={isSuperAdmin?deleteProject:null}/>:<div className="im-project-cards">{filtered.map(p=><article className="im-project-card" key={p.id}><div className="im-project-card-top"><span className="pill">{p.status_label||enumToStatus(p.status)}</span><small>{p.priority||'Normal'}</small></div><h3>{p.project_name}</h3><p>{p.clients?.company_name||clients.find(c=>c.id===p.client_id)?.company_name||'No client'} · {p.project_location||'Location not set'}</p><div className="im-progress-line"><i style={{width:`${Math.max(0,Math.min(100,Number(p.progress||0)))}%`}}/></div><div className="im-project-card-foot"><b>{Number(p.progress||0)}%</b><span>{p.deadline_date?`Due ${new Date(p.deadline_date).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}`:'No deadline'}</span></div><div className="im-card-actions"><button className="outline" onClick={()=>openHistory(p)}>History</button>{can('can_edit_projects')&&<button className="outline" onClick={()=>editProject(p)}>Edit</button>}</div></article>)}</div>}</section>}
 {page==='Clients'&&can('can_manage_clients')&&<section className="panel"><div className="panel-head"><div><h3>Client Directory</h3><p>Clients connected to your projects</p></div><button className="primary" onClick={()=>{setEditClientId(null);setClientForm({company_name:'',contact_name:'',designation:'',mobile:'',whatsapp:''});setClientModal(true)}}><Plus size={18}/> Add Client</button></div><div className="client-grid">{clients.map(c=><div className="client-card" key={c.id}><div className="client-icon"><Building2/></div><b>{c.company_name}</b><span>{c.contact_name||'Contact not set'}</span><small>{c.mobile||'—'}</small><div className="record-actions">{whatsappLink(c.whatsapp)?<a className="whatsapp-btn" style={{display:"inline-flex",alignItems:"center",gap:6,padding:"7px 9px",borderRadius:8,background:"#e8f8ee",color:"#128c4a",textDecoration:"none",fontWeight:600,fontSize:12}} href={whatsappLink(c.whatsapp)} target="_blank" rel="noreferrer" title={`Chat with ${c.contact_name||c.company_name} on WhatsApp`} aria-label="Open WhatsApp"><MessageCircle size={16}/><span>WhatsApp</span></a>:<button className="outline" disabled title="WhatsApp number not set"><MessageCircle size={16}/></button>}<button className="outline" onClick={()=>editClient(c)}><Pencil size={14}/> Edit</button><button className="danger-btn" onClick={()=>deleteClient(c)}><Trash2 size={14}/> Delete</button></div></div>)}</div>{!clients.length&&<Empty text="No clients found in database."/>}</section>}
 {page==='Employees'&&can('can_manage_employees')&&<section className="panel"><div className="panel-head"><div><h3>Team Directory</h3><p>Office members and weekly workload</p></div><button className="primary" onClick={()=>{setEditEmployeeId(null);setEmployeeForm({full_name:'',role:'graphics_designer',phone:'',whatsapp:'',user_id:'',password:''});setEmployeeModal(true)}}><Plus size={18}/> Add Employee</button></div><div className="im-employee-toolbar"><div className="im-view-toggle"><button className={employeeView==='cards'?'active':''} onClick={()=>setEmployeeView('cards')}><Grid2X2 size={15}/> Cards</button><button className={employeeView==='list'?'active':''} onClick={()=>setEmployeeView('list')}><List size={15}/> List</button></div><input className="im-employee-search" value={employeeSearch} onChange={e=>setEmployeeSearch(e.target.value)} placeholder="Search employees…"/></div><div className="im-employee-role-filters"><button type="button" className={employeeRoleFilter==='all'?'active':''} onClick={()=>setEmployeeRoleFilter('all')}>All <b>{employees.length}</b></button>{employeeRoleOptions.map(item=><button type="button" key={item.role} className={employeeRoleFilter===item.role?'active':''} onClick={()=>setEmployeeRoleFilter(item.role)}>{item.label} <b>{item.count}</b></button>)}</div>{(()=>{const filteredEmployees=employees.filter(e=>(employeeRoleFilter==='all'||((e.role==='chief_designer'?'graphics_designer':e.role)||'other')===employeeRoleFilter)&&String(e.full_name||'').toLowerCase().includes(employeeSearch.toLowerCase()));return <>{employeeView==='cards'?<EmployeeCards employees={filteredEmployees} projects={projects} supabase={supabase} onSelect={setSelectedEmployee}/>:<div className="employee-list">{filteredEmployees.map(e=><div className="employee" key={e.id}><div className="employee-list-avatar">{e.avatar_url?<img src={e.avatar_url} alt={`${e.full_name} profile`} />:(e.full_name||'U')[0]}</div><div><b>{e.full_name}</b><small>{e.role?.replaceAll('_',' ')}</small></div><span className={`status ${e.is_active?'active':'inactive'}`}>{e.is_active?'Active':'Inactive'}</span><div className="record-actions compact">{whatsappLink(e.whatsapp)?<a className="whatsapp-btn" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:5,padding:"7px 9px",borderRadius:8,background:"#e8f8ee",color:"#128c4a",textDecoration:"none"}} href={whatsappLink(e.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle size={16}/></a>:<button className="outline" disabled><MessageCircle size={16}/></button>}<button className="outline" onClick={()=>editEmployee(e)} title="Edit"><Pencil size={14}/></button><button className="danger-btn" onClick={()=>deleteEmployee(e)} title="Delete"><Trash2 size={14}/></button></div></div>)}</div>}{!filteredEmployees.length&&<Empty text="No matching team members."/>}</>})()}</section>}
 {page==='Performance'&&can('can_view_reports')&&<PerformanceView projects={projects} employees={employees}/>}
 {page==='Reports'&&can('can_view_reports')&&<ReportsView projects={projects} employees={employees} clients={clients} due={due} showPayments={can('can_view_payments')} period={reportPeriod} setPeriod={setReportPeriod} date={reportDate} setDate={setReportDate}/>}
 {page==='Billing'&&(can('can_view_payments')||can('can_update_payments')||can('can_manage_billing'))&&<BillingView supabase={supabase} clients={clients} projects={projects} currentUser={userName||session.user.email?.split('@')[0]||'User'} userId={session.user.id} canCreate={can('can_manage_billing')||can('can_update_payments')} isSuperAdmin={isSuperAdmin}/> }
 {page==='Notifications'&&<section className="panel"><div className="panel-head"><div><h3>Notification Center</h3><p>Your latest project and workspace notifications</p></div><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button className="outline" onClick={toggleToast} title="Toggle instant notification popups">Toast {toastEnabled?'ON':'OFF'}</button><button className="outline" onClick={loadNotifications}><RefreshCw size={15}/> Refresh</button><button className="outline" onClick={markAllNotificationsRead} disabled={!notifications.some(n=>!n.is_read)}><CheckCheck size={15}/> Mark all as read</button></div></div>{notificationLoading?<p>Loading notifications…</p>:notifications.length?notifications.map(n=><button key={n.id} onClick={()=>openNotification(n)} style={{width:'100%',display:'flex',gap:12,alignItems:'flex-start',textAlign:'left',padding:15,border:0,borderBottom:'1px solid #e8edf4',background:n.is_read?'#fff':'#f0f6ff',cursor:'pointer',color:'#17243b'}}><span style={{width:9,height:9,borderRadius:20,background:n.is_read?'#cbd5e1':'#ef4444',marginTop:7,flexShrink:0}}/><span style={{flex:1,minWidth:0}}><b style={{display:'block'}}>{n.title}</b><span style={{display:'block',marginTop:4,color:'#475569',fontSize:13}}>{n.message}</span><small style={{display:'block',marginTop:6,color:'#64748b'}}>{n.created_at?new Date(n.created_at).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):''}</small></span><small style={{color:n.is_read?'#64748b':'#2563eb',fontWeight:700}}>{n.is_read?'Read':'Unread'}</small></button>):<div className="notice">No notifications yet. New project activity will appear here.</div>}</section>}
 {page==='Settings'&&isSuperAdmin&&<section className="panel role-permissions"><div className="panel-head"><div><h3>Role Permissions</h3></div><button className="outline" onClick={loadRoleMatrix}>Refresh</button></div>{permissionLoading?<p>Loading…</p>:<div className="table-wrap"><table><thead><tr><th>DESIGNATION</th>{PERMISSION_FIELDS.map(([k,l])=><th key={k}>{l}</th>)}</tr></thead><tbody>{ROLE_OPTIONS.map(([role,label])=><tr key={role}><td><b>{label}</b></td>{PERMISSION_FIELDS.map(([key])=><td key={key}><input type="checkbox" disabled={permissionSaving} checked={rolePermissionsByRole[role]?.[key]===true} onChange={e=>saveRolePermission(role,key,e.target.checked)}/></td>)}</tr>)}</tbody></table></div>}</section>}
 </div><footer>© 2026 Ashik Al Asad. All Rights Reserved. <span>Project Management System</span></footer><nav className="im-mobile-bottom-nav" aria-label="Mobile navigation">
<button className={page==='Dashboard'?'active':''} onClick={()=>setPage('Dashboard')}><LayoutDashboard size={18}/><span>Home</span></button>
<button className={page==='Projects'?'active':''} onClick={()=>setPage('Projects')}><FolderKanban size={18}/><span>Projects</span></button>
<button className={page==='Tasks'?'active':''} onClick={()=>setPage('Tasks')}><ClipboardList size={18}/><span>Tasks</span></button>
<button className={page==='Calendar'?'active':''} onClick={()=>setPage('Calendar')}><CalendarDays size={18}/><span>Calendar</span></button>
{can('can_manage_employees')?<button className={page==='Employees'?'active':''} onClick={()=>setPage('Employees')}><Users size={18}/><span>Team</span></button>:<button className={page==='My Settings'?'active':''} onClick={()=>setPage('My Settings')}><UserCog size={18}/><span>Profile</span></button>}
</nav></main>
 {notificationToast&&<div className="notification-toast-motion" role="status" aria-live="polite" style={{position:'fixed',right:22,top:86,zIndex:9999,width:'min(390px,calc(100vw - 32px))',background:'#fff',border:'1px solid #dbe4ef',borderLeft:'4px solid #16a34a',borderRadius:14,boxShadow:'0 14px 40px rgba(15,23,42,.18)',padding:16,color:'#17243b'}}><div style={{display:'flex',alignItems:'flex-start',gap:10}}><Bell size={19} color="#16a34a"/><button onClick={()=>setNotificationToast(null)} aria-label="Dismiss notification" style={{marginLeft:'auto',border:0,background:'transparent',cursor:'pointer',color:'#64748b'}}><X size={17}/></button></div><button onClick={()=>{openNotification(notificationToast);setNotificationToast(null)}} style={{display:'block',width:'100%',textAlign:'left',border:0,background:'transparent',padding:'8px 0 0',cursor:'pointer',color:'inherit'}}><b style={{display:'block',fontSize:14}}>{notificationToast.title||'New Notification'}</b><span style={{display:'block',fontSize:13,color:'#475569',marginTop:5}}>{notificationToast.message||'You have a new notification.'}</span><small style={{display:'block',marginTop:8,color:'#16a34a',fontWeight:700}}>Click to open</small></button></div>}
 {clientModal&&<div className="modal-back" onClick={()=>{setClientModal(false);setEditClientId(null)}}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">CLIENT SETUP</span><h2>{editClientId?'Edit Client':'Add New Client'}</h2></div><button className="icon-btn" onClick={()=>{setClientModal(false);setEditClientId(null)}}><X/></button></div><form onSubmit={createClient}><div className="form-grid"><div className="field full"><label>Company Name *</label><input required value={clientForm.company_name} onChange={e=>setClientForm({...clientForm,company_name:e.target.value})}/></div><div className="field"><label>Contact Person</label><input value={clientForm.contact_name} onChange={e=>setClientForm({...clientForm,contact_name:e.target.value})}/></div><div className="field"><label>Designation</label><input value={clientForm.designation} onChange={e=>setClientForm({...clientForm,designation:e.target.value})}/></div><div className="field"><label>Mobile</label><input value={clientForm.mobile} onChange={e=>setClientForm({...clientForm,mobile:e.target.value})}/></div><div className="field"><label>WhatsApp</label><input value={clientForm.whatsapp} onChange={e=>setClientForm({...clientForm,whatsapp:e.target.value})}/></div></div><div className="modal-actions"><button type="button" className="outline" onClick={()=>setClientModal(false)}>Cancel</button><button className="primary" disabled={saving}>{saving?'Saving…':editClientId?'Update Client':'Save Client'}</button></div></form></div></div>}
 {employeeModal&&<div className="modal-back" onClick={()=>{setEmployeeModal(false);setEditEmployeeId(null)}}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">TEAM SETUP</span><h2>{editEmployeeId?'Edit Employee':'Add Employee & Login'}</h2></div><button className="icon-btn" onClick={()=>{setEmployeeModal(false);setEditEmployeeId(null)}}><X/></button></div><form onSubmit={createEmployee}><div className="form-grid"><div className="field full"><label>Full Name *</label><input required value={employeeForm.full_name} onChange={e=>setEmployeeForm({...employeeForm,full_name:e.target.value})}/></div><div className="field"><label>Designation / Role *</label><select value={employeeForm.role} onChange={e=>setEmployeeForm({...employeeForm,role:e.target.value})}>{ROLE_OPTIONS.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></div><div className="field"><label>Mobile</label><input value={employeeForm.phone} onChange={e=>setEmployeeForm({...employeeForm,phone:e.target.value})}/></div><div className="field full"><label>WhatsApp</label><input value={employeeForm.whatsapp} onChange={e=>setEmployeeForm({...employeeForm,whatsapp:e.target.value})}/></div>{editEmployeeId&&<div className="field full"><label>Employee Profile Photo</label><div className="employee-photo-editor">{employeePhotoPreview&&!removeEmployeePhoto?<img src={employeePhotoPreview} alt="Employee preview"/>:<div className="employee-photo-placeholder">{(employeeForm.full_name||'U')[0]}</div>}<div className="employee-photo-controls"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>selectEmployeePhoto(e.target.files?.[0])}/><small>JPG, PNG or WebP · Maximum 5 MB</small>{employeePhotoPreview&&!removeEmployeePhoto&&<button type="button" className="danger-btn" onClick={()=>{setEmployeePhotoFile(null);setEmployeePhotoPreview('');setRemoveEmployeePhoto(true)}}>Remove Photo</button>}{removeEmployeePhoto&&<small>Photo will be removed when you save.</small>}</div></div></div>}{!editEmployeeId&&<div className="field full"><div className="notice">Create the employee first, then open Edit Employee to upload their profile photo.</div></div>}{!editEmployeeId&&<><div className="field"><label>Employee User ID *</label><input required minLength={3} maxLength={32} pattern="[a-zA-Z0-9._-]+" placeholder="e.g. ashik" value={employeeForm.user_id} onChange={e=>setEmployeeForm({...employeeForm,user_id:e.target.value.toLowerCase()})}/><small>Login ID: user ID + @innovation.local</small></div><div className="field"><label>Login Password * (8+ characters)</label><input required minLength={8} type="password" value={employeeForm.password} onChange={e=>setEmployeeForm({...employeeForm,password:e.target.value})}/></div></>}</div>{!editEmployeeId&&<div className="notice" style={{marginTop:14}}>Employee directory and login account will be created together.</div>}<div className="modal-actions"><button type="button" className="outline" onClick={()=>setEmployeeModal(false)}>Cancel</button><button className="primary" disabled={saving}>{saving?'Saving…':editEmployeeId?'Update Employee':'Create Employee & Login'}</button></div></form></div></div>}
 {selectedEmployee&&<div className="im-modal-back" onClick={()=>setSelectedEmployee(null)}><div className="im-modal" onClick={e=>e.stopPropagation()}><div className="im-modal-title"><h3>{selectedEmployee.full_name}</h3><button onClick={()=>setSelectedEmployee(null)}>×</button></div><p>{(selectedEmployee.role||'Employee').replaceAll('_',' ')}</p><div className="im-employee-detail-stats"><div><b>{projects.filter(p=>[p.assigned_designer_name,p.assigned_pasting_name,p.assigned_marketing_name].includes(selectedEmployee.full_name)&&isProjectInProgress(p)).length}</b><small>Running</small></div><div><b>{projects.filter(p=>[p.assigned_designer_name,p.assigned_pasting_name,p.assigned_marketing_name].includes(selectedEmployee.full_name)&&isProjectCompleted(p)).length}</b><small>Completed</small></div><div><b>{projects.filter(p=>[p.assigned_designer_name,p.assigned_pasting_name,p.assigned_marketing_name].includes(selectedEmployee.full_name)&&isProjectOnHold(p)).length}</b><small>Hold</small></div></div><h4>Assigned projects</h4>{projects.filter(p=>[p.assigned_designer_name,p.assigned_pasting_name,p.assigned_marketing_name].includes(selectedEmployee.full_name)).map(p=><div className="im-employee-project-row" key={p.id}><span>{p.project_name}</span><small>{p.status_label||enumToStatus(p.status)}</small></div>)}{can('can_manage_employees')&&<button className="primary" style={{marginTop:12,width:"100%"}} onClick={()=>openEmployeeVcard(selectedEmployee)}>Create / Edit Digital Profile</button>}<button className="outline" style={{marginTop:8,width:"100%"}} onClick={()=>setSelectedEmployee(null)}>Close</button></div></div>}
 {vcardEmployee&&<div className="modal-back" onClick={()=>setVcardEmployee(null)}><div className="modal im-vcard-admin-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">INNOVATION MEDIA · DIGITAL V-CARD</span><h2>{vcardEmployee.full_name}</h2></div><button className="icon-btn" onClick={()=>setVcardEmployee(null)}><X/></button></div><form onSubmit={saveEmployeeVcard}><div className="im-vcard-admin-grid">{[['first_name','First Name'],['last_name','Last Name'],['designation','Designation'],['department','Department'],['employee_code','Employee ID'],['email','Work Email'],['phone','Contact Number'],['whatsapp','WhatsApp Number'],['blood_group','Blood Group'],['date_of_birth','Date of Birth'],['joining_date','Joining Date'],['facebook','Facebook URL'],['instagram','Instagram URL'],['linkedin','LinkedIn URL'],['behance','Behance URL'],['website','Company Website URL'],['ceo_signature_url','CEO Signature Image URL'],['nid_number','NID Number · Private'],['birth_certificate_number','Birth Certificate No. · Private']].map(([key,label])=><label className="field" key={key}><span>{label}</span><input type={key.includes('date')?'date':'text'} value={vcardForm[key]||''} onChange={e=>setVcardForm(v=>({...v,[key]:e.target.value}))}/></label>)}<label className="field im-vcard-wide"><span>About Me</span><textarea rows="3" value={vcardForm.bio||''} onChange={e=>setVcardForm(v=>({...v,bio:e.target.value}))}/></label><label className="field im-vcard-wide"><span>Public Profile URL Slug</span><input required value={vcardForm.slug||''} onChange={e=>setVcardForm(v=>({...v,slug:e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,'-')}))}/></label><div className="field im-vcard-wide im-vcard-photo-upload"><span>Transparent Profile Photo (PNG)</span><div className="im-vcard-photo-upload-row">{(vcardPhotoFile||vcardForm.avatar_url)&&<img src={vcardPhotoFile?URL.createObjectURL(vcardPhotoFile):vcardForm.avatar_url} alt="Profile photo preview"/>}<label className="outline im-vcard-file-label">Choose transparent PNG<input type="file" accept="image/png,.png" onChange={e=>{const file=e.target.files?.[0]||null;setVcardPhotoFile(file);e.target.value='';}}/></label><small>{vcardPhotoFile? vcardPhotoFile.name : 'PNG with transparent background recommended. The portrait fade is applied automatically.'}</small></div></div><div className="notice im-vcard-wide">Upload a transparent-background PNG so the employee cut-out blends into the Illustrator artwork. NID and Birth Certificate remain private and are never displayed publicly.</div><label className="im-vcard-publish im-vcard-wide"><input type="checkbox" checked={vcardForm.is_published!==false} onChange={e=>setVcardForm(v=>({...v,is_published:e.target.checked}))}/> Publish public profile</label></div>{vcardError&&<div className="notice" style={{marginTop:12}}>{vcardError}</div>}<div className="im-vcard-link-row"><span>{publicProfileUrl||'Profile link will appear here'}</span>{publicProfileUrl&&<button type="button" className="outline" onClick={()=>navigator.clipboard?.writeText(publicProfileUrl)}>Copy Link</button>}</div><div className="modal-actions"><button type="button" className="outline" onClick={()=>setVcardEmployee(null)}>Close</button><button className="primary" disabled={vcardSaving}>{vcardSaving?'Saving…':'Save Digital Profile'}</button></div></form></div></div>}
 {historyProject&&<div className="modal-back" onClick={()=>setHistoryProject(null)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">PROJECT TIMELINE</span><h2>{historyProject.project_name} · Update History</h2></div><button className="icon-btn" onClick={()=>setHistoryProject(null)}><X/></button></div>{historyLoading?<p>Loading history…</p>:historyRows.length?<div className="history-list">{historyRows.map(h=><div className="history-item" key={h.id} style={{display:'flex',gap:14,alignItems:'flex-start',padding:'16px 0',borderBottom:'1px solid #e8edf4'}}>
  <div className="history-dot" style={{flex:'0 0 10px',marginTop:7}}/>
  <div style={{flex:1,minWidth:0}}>
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
    <b style={{fontSize:15,color:'#17243b'}}>{h.designer_name||'Designer not assigned'}</b>
    <span style={{fontSize:12,fontWeight:700,color:'#2563eb',background:'#eff6ff',padding:'5px 9px',borderRadius:20}}>{h.progress??0}% Progress</span>
   </div>
   <small style={{display:'block',marginTop:5,color:'#64748b'}}>{h.created_at?new Date(h.created_at).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true}):'Time not available'}</small>
   <p style={{margin:'10px 0 5px',color:'#263449'}}><strong>Status:</strong> {enumToStatus(h.status)||'Status not set'}{h.comment&&` — ${h.comment}`}</p>
   <small style={{display:'block',marginTop:7,color:'#64748b'}}>Updated by: <strong style={{color:'#334155'}}>{(h.author_id&&historyAuthors[h.author_id])||(h.author_id===session?.user?.id?userName:null)||'User name unavailable'}</strong></small>
  </div>
 </div>)}</div>:<div className="notice">No update history yet. Edit progress or status to create the first history entry.</div>}<div className="modal-actions"><button className="primary" onClick={()=>setHistoryProject(null)}>Close</button></div></div></div>}
 {modal&&<div className="modal-back" onClick={()=>setModal(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">PROJECT SETUP</span><h2>{editProjectId?'Edit Project':'Create New Project'}</h2></div><button className="icon-btn" onClick={()=>setModal(false)}><X/></button></div><form onSubmit={createProject}><div className="form-grid"><div className="field full"><label>Project Name *</label><input required value={form.project_name} onChange={e=>setForm({...form,project_name:e.target.value})} placeholder="e.g. ABC Office Branding"/></div><div className="field"><label>Client</label><select value={form.client_id} onChange={e=>setForm({...form,client_id:e.target.value})}><option value="">Select client</option>{clients.map(c=><option value={c.id} key={c.id}>{c.contact_name?.trim()||c.company_name||'Unnamed Client'}</option>)}</select></div><div className="field"><label>Client Reference</label><select value={form.client_reference_name||''} onChange={e=>setForm({...form,client_reference_name:e.target.value})}><option value="">Select reference (optional)</option>{employees.map(e=><option value={e.full_name} key={e.id}>{e.full_name}</option>)}</select></div><div className="field"><label>Project Location</label><input value={form.project_location} onChange={e=>setForm({...form,project_location:e.target.value})} placeholder="Project site address"/></div><div className="field full"><label>Work Types</label><div className="checks">{['Wall Branding','Office Interior Branding','Glass Branding','Reception Branding','Ceiling Branding','Floor Branding','Sign Edge','Sign Board','LED Board','Other'].map(w=><label className="check" key={w}><input type="checkbox" checked={form.work_types.includes(w)} onChange={e=>setForm({...form,work_types:e.target.checked?[...form.work_types,w]:form.work_types.filter(x=>x!==w)})}/>{w}</label>)}</div></div><div className="field full"><label>Client Requirement</label><textarea value={form.client_requirement} onChange={e=>setForm({...form,client_requirement:e.target.value})} placeholder="Write project requirements…"/></div><div className="field"><label>Assigned Designer</label><select value={form.assigned_designer_name} onChange={e=>setForm({...form,assigned_designer_name:e.target.value})}><option value="">Select designer</option>{employees.filter(x=>['graphics_designer','chief_designer'].includes(x.role)).map(x=><option key={x.id}>{x.full_name}</option>)}</select></div><div className="field"><label>Assigned Pastingman</label><select value={form.assigned_pasting_name} onChange={e=>setForm({...form,assigned_pasting_name:e.target.value})}><option value="">Select pastingman</option>{employees.filter(x=>x.role==='pasting').map(x=><option key={x.id}>{x.full_name}</option>)}</select></div><div className="field"><label>Assigned Marketing Officer</label><select value={form.assigned_marketing_name} onChange={e=>setForm({...form,assigned_marketing_name:e.target.value})}><option value="">Select marketing officer</option>{employees.filter(x=>x.role==='marketing').map(x=><option key={x.id}>{x.full_name}</option>)}</select></div><div className="field"><label>Progress (%)</label><input type="number" min="0" max="100" value={form.progress} onChange={e=>setForm({...form,progress:Number(e.target.value)})}/></div><div className="field"><label>Project Status</label><select value={form.status_label} onChange={e=>setForm({...form,status_label:e.target.value})}>{['Design Running','Waiting for client approval','Design approved','Waiting for pasting','Hold','Project Handover Done','Project Cancelled'].map(x=><option key={x}>{x}</option>)}</select></div><div className="field full"><label>Current Status Comment</label><textarea value={form.status_comment} onChange={e=>setForm({...form,status_comment:e.target.value})} placeholder="Short update / cancellation reason…" required={form.status_label==='Project Cancelled'}/></div><div className="field"><label>Start Date</label><input type="date" value={form.start_date} onChange={e=>setForm({...form,start_date:e.target.value})}/></div><div className="field"><label>Handover Date</label><input type="date" value={form.handover_date} onChange={e=>setForm({...form,handover_date:e.target.value})}/></div><div className="field"><label>Deadline Date</label><input type="date" value={form.deadline_date||''} onChange={e=>setForm({...form,deadline_date:e.target.value})}/><small>Separate from Handover Date</small></div><div className="field"><label>Project Priority</label><select value={form.priority||'Normal'} onChange={e=>setForm({...form,priority:e.target.value})}><option>Urgent</option><option>High</option><option>Normal</option></select></div><div className="field"><label>Design Revision Count</label><input type="number" min="0" step="1" value={form.revision_count??0} onChange={e=>setForm({...form,revision_count:Number(e.target.value)})}/><small>Update this count whenever a revision is requested</small></div>{can('can_update_payments')&&<><div className="field"><label>Total Bill (৳)</label><input type="number" min="0" value={form.total_bill} onChange={e=>setForm({...form,total_bill:Number(e.target.value)})}/></div><div className="field"><label>Advance (৳)</label><input type="number" min="0" value={form.advance} onChange={e=>setForm({...form,advance:Number(e.target.value)})}/></div><div className="field"><label>Paid on Completion (৳)</label><input type="number" min="0" value={form.paid_on_completion} onChange={e=>setForm({...form,paid_on_completion:Number(e.target.value)})}/></div></>}</div><div className="modal-actions"><button type="button" className="outline" onClick={()=>setModal(false)}>Cancel</button><button className="primary" disabled={saving}>{saving?'Saving…':editProjectId?'Update Project':'Create Project'}</button></div></form></div></div>}
 </div></>;
}


const BILLING_COMPANIES={
 innovation_media:{key:'innovation_media',code:'IM',name:'Innovation Media',logo:'/logo-color.png',phone:'+880-1926007980',email:'innovationmedia20@gmail.com',address:'3/1, Skyview Henoluxe Center (G Floor), Purana Paltan, Dhaka-1000',primary:'#173a72',accent:'#f47b20',signer:'',designation:''},
 sign_edge:{key:'sign_edge',code:'SE',name:'Sign Edge',logo:'/sign-edge-logo.png',phone:'+8801 919 862 216',email:'signedgebd@gmail.com',address:'3/1, Skyview Henoluxe Center (G Floor), Purana Paltan, Dhaka-1000',primary:'#07543d',accent:'#c5a52e',signer:'Md Ataur Rahman Robin',designation:'COO'},
 aesthetic_edge:{key:'aesthetic_edge',code:'AE',name:'Aesthetic Edge',logo:'/aesthetic-edge-logo.png',phone:'+880 1985-076287',email:'',address:'3/1, Skyview Henoluxe Center (G Floor), Purana Paltan, Dhaka-1000',primary:'#80643b',accent:'#b69a69',signer:'',designation:''}
};
const moneyBD=(v)=>Number(v||0).toLocaleString('en-BD',{minimumFractionDigits:2,maximumFractionDigits:2});
const htmlSafe=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function BillingView({supabase,clients,projects,currentUser,userId,canCreate,isSuperAdmin}){
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Dhaka'});
 const [docs,setDocs]=useState([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState('');
 const [showForm,setShowForm]=useState(false),[editingDocId,setEditingDocId]=useState(null),[docType,setDocType]=useState('quotation'),[companyKey,setCompanyKey]=useState('innovation_media');
 const [clientId,setClientId]=useState(''),[clientName,setClientName]=useState(''),[clientPhone,setClientPhone]=useState(''),[clientEmail,setClientEmail]=useState(''),[clientAddress,setClientAddress]=useState(''),[projectId,setProjectId]=useState(''),[projectName,setProjectName]=useState('');
 const [docDate,setDocDate]=useState(today),[items,setItems]=useState([{description:'',size:'',sft:'',qty:1,rate:0}]),[discount,setDiscount]=useState(0),[advance,setAdvance]=useState(0),[paid,setPaid]=useState(0),[otherDue,setOtherDue]=useState(0),[paymentDate,setPaymentDate]=useState(today),[paymentMethod,setPaymentMethod]=useState('Cash'),[notes,setNotes]=useState('');
 const [savedDoc,setSavedDoc]=useState(null);
 const company=BILLING_COMPANIES[companyKey];
 const gross=items.reduce((sum,x)=>sum+(Number(x.sft)>0?Number(x.sft):1)*Number(x.qty||0)*Number(x.rate||0),0);
 const net=Math.max(0,gross-Number(discount||0));
 const totalPaid=docType==='invoice'?Math.max(Number(advance||0),Number(paid||0)):0;
 const amountReceived=docType==='invoice'?totalPaid:Number(advance||0);
 const due=Math.max(0,net-amountReceived),currentDue=due+Number(otherDue||0);
 async function refresh(){setLoading(true);const {data,error}=await supabase.from('billing_documents').select('*').order('created_at',{ascending:false}).limit(100);if(error)setError(error.message);else setDocs(data||[]);setLoading(false)}
 React.useEffect(()=>{refresh()},[]);
 function resetForm(){setEditingDocId(null);setClientId('');setClientName('');setClientPhone('');setClientEmail('');setClientAddress('');setProjectId('');setProjectName('');setDocDate(today);setItems([{description:'',size:'',sft:'',qty:1,rate:0}]);setDiscount(0);setAdvance(0);setPaid(0);setOtherDue(0);setPaymentDate(today);setPaymentMethod('Cash');setNotes('');setError('');setSavedDoc(null)}
 function selectClient(id){setClientId(id);const c=clients.find(x=>x.id===id);if(c){setClientName(c.company_name?(c.contact_name?`${c.company_name} (${c.contact_name})`:c.company_name):(c.contact_name||''));setClientPhone(c.mobile||c.whatsapp||'');setClientEmail(c.email||'');setClientAddress(c.address||'')}}
 function selectProject(id){setProjectId(id);const p=projects.find(x=>x.id===id);if(p){setProjectName(p.project_name||'');if(p.client_id){selectClient(p.client_id)}}}
 function updateItem(index,key,value){setItems(rows=>rows.map((r,i)=>i===index?{...r,[key]:value}:r))}
 function addItem(){setItems(rows=>[...rows,{description:'',size:'',sft:'',qty:1,rate:0}])}
 async function saveDocument(e){e.preventDefault();if(!canCreate){setError('You do not have permission to create or edit quotation/invoice.');return}if(!clientName.trim()){setError('Please enter the client name.');return}if(!items.some(x=>x.description.trim())){setError('Please add at least one item description.');return}setSaving(true);setError('');
  const cleanItems=items.filter(x=>x.description.trim()).map(x=>({...x,sft:Number(x.sft||0),qty:Number(x.qty||0),rate:Number(x.rate||0),total:(Number(x.sft)>0?Number(x.sft):1)*Number(x.qty||0)*Number(x.rate||0)}));
  const paymentRows=docType==='invoice'&&totalPaid>0?[{date:paymentDate,method:paymentMethod,amount:totalPaid}]:[];
  const existing=editingDocId?docs.find(x=>String(x.id)===String(editingDocId)):null;
  let documentNumber=existing?.document_number;
  if(!editingDocId){
   const {data:numberData,error:numberError}=await supabase.rpc('create_billing_document_number',{p_company_key:companyKey,p_document_type:docType,p_document_year:Number(String(docDate).slice(0,4))});
   if(numberError||!numberData){setError('Document number তৈরি হয়নি। আগে billing_module_setup.sql Supabase SQL Editor-এ Run করো। '+(numberError?.message||''));setSaving(false);return}
   documentNumber=numberData;
  }
  const payload={document_type:docType,company_key:companyKey,company_name:company.name,company_snapshot:company,document_number:documentNumber,document_date:docDate,prepared_by:existing?.prepared_by||currentUser,prepared_by_user_id:existing?.prepared_by_user_id||userId,client_id:clientId||null,client_name:clientName.trim(),client_phone:clientPhone,client_email:clientEmail,client_address:clientAddress,project_id:projectId||null,project_name:projectName,items:cleanItems,gross_total:gross,discount:Number(discount||0),net_total:net,advance:Number(advance||0),total_paid:totalPaid,due,other_due:Number(otherDue||0),current_due:currentDue,payments:paymentRows,notes};
  const result=editingDocId
   ?await supabase.from('billing_documents').update(payload).eq('id',editingDocId).select().single()
   :await supabase.from('billing_documents').insert(payload).select().single();
  if(result.error){setError(`Document ${editingDocId?'update':'save'} failed: `+result.error.message);setSaving(false);return}
  const data=result.data;setSavedDoc(data);
  setDocs(rows=>editingDocId?rows.map(row=>String(row.id)===String(editingDocId)?data:row):[data,...rows]);
  setShowForm(false);setSaving(false);resetForm();
 }
 function editBillingDocument(doc){
  if(!canCreate)return;
  setEditingDocId(doc.id);setDocType(doc.document_type||'quotation');setCompanyKey(doc.company_key||'innovation_media');
  setClientId(doc.client_id||'');setClientName(doc.client_name||'');setClientPhone(doc.client_phone||'');setClientEmail(doc.client_email||'');setClientAddress(doc.client_address||'');
  setProjectId(doc.project_id||'');setProjectName(doc.project_name||'');setDocDate(doc.document_date||today);
  setItems(Array.isArray(doc.items)&&doc.items.length?doc.items.map(x=>({description:x.description||'',size:x.size||'',sft:x.sft??'',qty:x.qty??1,rate:x.rate??0})): [{description:'',size:'',sft:'',qty:1,rate:0}]);
  setDiscount(Number(doc.discount||0));setAdvance(Number(doc.advance||0));setPaid(Number(doc.total_paid??doc.advance??0));setOtherDue(Number(doc.other_due||0));
  const firstPayment=Array.isArray(doc.payments)&&doc.payments.length?doc.payments[0]:null;
  setPaymentDate(firstPayment?.date||doc.document_date||today);setPaymentMethod(firstPayment?.method||'Cash');setNotes(doc.notes||'');setError('');setShowForm(true);
 }
  async function deleteBillingDocument(doc){
  if(!isSuperAdmin)return;
  if(!window.confirm(`Permanently delete ${doc.document_type==='invoice'?'invoice':'quotation'} ${doc.document_number}? This cannot be undone.`))return;
  setSaving(true);setError('');
  const {error}=await supabase.from('billing_documents').delete().eq('id',doc.id);
  if(error)setError('Document delete failed: '+error.message);
  else setDocs(rows=>rows.filter(row=>row.id!==doc.id));
  setSaving(false);
 }
function printDocument(doc){
  const co=doc.company_snapshot||BILLING_COMPANIES[doc.company_key]||BILLING_COMPANIES.innovation_media;
  const isInvoice=doc.document_type==='invoice';
  // Use the document number as the suggested PDF filename in the browser print dialog.
  const fileBaseName=String(doc.document_number|| (isInvoice?'Invoice':'Quotation')).replace(/[\\/:*?"<>|]+/g,'-').trim() || (isInvoice?'Invoice':'Quotation');
  const displayDate=doc.document_date?new Date(doc.document_date+'T12:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'long',year:'numeric'}):'';
  const items=(doc.items||[]).map((x,i)=>`<tr><td class="center">${i+1}</td><td>${htmlSafe(x.description||'—')}</td><td class="center">${htmlSafe(x.size||'—')}</td><td class="num">${moneyBD(x.sft)}</td><td class="num">${moneyBD(x.qty)}</td><td class="num">${moneyBD(x.total)}</td></tr>`).join('');
  const payments=(doc.payments||[]).map(x=>`<tr><td>${htmlSafe(x.date||'—')}</td><td>${htmlSafe(x.method||'—')}</td><td class="num">${moneyBD(x.amount)}</td></tr>`).join('');
  const net=Number(doc.net_total||0);
  const totalPaid=Number(doc.total_paid??doc.advance??0);
  const currentDue=Math.max(0,Number(doc.current_due??doc.due??(net-totalPaid)));
  const isFullyPaid=isInvoice&&currentDue<=0.005;
  const paidStamp=isFullyPaid?'<div class="paid-stamp" aria-label="Paid in full">PAID</div>':'';
  const companyEmail=co.email?`<br><span>Email: ${htmlSafe(co.email)}</span>`:'';
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>${htmlSafe(fileBaseName)}</title><style>
   @page{size:A4 portrait;margin:13mm 12mm 22mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff}body{width:186mm;max-width:186mm;margin:0 auto;font:11px Arial,Helvetica,sans-serif;color:#333;position:relative;padding:0;min-height:0}
   .topline{height:2px;background:#ccc;margin-bottom:8mm}.header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:0 3mm 5mm;border-bottom:1px solid #ddd}.logo{width:180px;height:55px;object-fit:contain;object-position:left center}.company{text-align:right;font-size:9px;line-height:1.55;color:#444;max-width:55%}.doc-meta{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;padding:5mm 3mm 3mm;border-bottom:1px solid #ddd}.doc-number{font-size:14px;font-weight:700}.date{text-align:right;font-size:9px;line-height:1.5}.section-title{font-size:12px;font-weight:700;margin:4mm 3mm 2mm}.customer{margin:0 3mm 5mm;padding:2mm 0 3mm;border-bottom:1px solid #ddd;line-height:1.7}.customer-grid{display:flex;flex-wrap:wrap;gap:3mm 8mm}.customer-grid span{display:inline-block}.order-title{font-size:14px;font-weight:700;margin:4mm 0 2mm}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #bbb;padding:7px 6px;vertical-align:middle;overflow-wrap:anywhere}th{font-size:10px;text-align:center;background:#f5f6f7;font-weight:700}.center{text-align:center}.num{text-align:right;white-space:nowrap}.items th:nth-child(1){width:7%}.items th:nth-child(2){width:34%}.items th:nth-child(3){width:17%}.items th:nth-child(4){width:14%}.items th:nth-child(5){width:10%}.items th:nth-child(6){width:18%}.totals{margin-top:0}.totals td:first-child{font-weight:700}.totals td:last-child{text-align:right;width:22%}.subhead{font-size:13px;font-weight:700;margin:5mm 0 2mm}.payments{margin-top:0}.summary{width:55%;margin:0 0 0 auto}.summary td{padding:6px}.words{margin:5mm 3mm 0;line-height:1.6;font-weight:600}.notes{margin:3mm 3mm 0;line-height:1.5}.footer{position:fixed;left:0;right:0;bottom:0;min-height:15mm;background:#626262;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:3mm 7mm;font-size:9px;line-height:1.4}.footer .phone{white-space:nowrap}.footer .address{text-align:right;max-width:55%}.paid-stamp{position:fixed;top:43%;left:34%;z-index:5;transform:rotate(-17deg);border:6px double #d71920;border-radius:10px;color:#d71920;padding:7px 24px 5px;font-size:58px;line-height:1;font-weight:900;letter-spacing:5px;opacity:.82;text-align:center;text-shadow:1px 1px 0 rgba(215,25,32,.12);pointer-events:none}.paid-stamp:after{content:'FULL PAYMENT RECEIVED';display:block;font-size:8px;letter-spacing:2px;margin-top:5px}.muted{color:#666}
   @media print{html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.footer{position:fixed}}
  </style></head><body><div class="topline"></div><header class="header"><img class="logo" src="${htmlSafe(co.logo||'/logo-color.png')}" onerror="this.style.display='none'"><div class="company"><b>${htmlSafe(co.name)}</b><br>${htmlSafe(co.address||'')}${co.phone?'<br>Phone: '+htmlSafe(co.phone):''}${companyEmail}</div></header>
  <div class="doc-meta"><div><div class="doc-number">${isInvoice?'Invoice':'Quotation'} ID #${htmlSafe(doc.document_number)}</div>${doc.project_name?`<div class="muted">Project: ${htmlSafe(doc.project_name)}</div>`:''}</div><div class="date">${isInvoice?'Invoice Generation Date':'Quotation Date'}:<br><b>${htmlSafe(displayDate)}</b><br><span>Prepared By: ${htmlSafe(doc.prepared_by||'—')}</span></div></div>
  <div class="section-title">Customer Details</div><div class="customer"><div class="customer-grid"><span><b>Name:</b> ${htmlSafe(doc.client_name||'—')}</span><span><b>Phone:</b> ${htmlSafe(doc.client_phone||'—')}</span>${doc.client_email?`<span><b>Email:</b> ${htmlSafe(doc.client_email)}</span>`:''}</div><div><b>Address:</b> ${htmlSafe(doc.client_address||'—')}</div></div>
  <div class="section-title order-title">${isInvoice?'Order Details':'Quotation Details'}</div><table class="items"><thead><tr><th>SL.</th><th>Product / Job Description</th><th>Size</th><th>SFT.</th><th>Qty</th><th>Total</th></tr></thead><tbody>${items||'<tr><td colspan="6">—</td></tr>'}</tbody></table>
  <table class="totals"><tr><td>Gross Total</td><td>${moneyBD(doc.gross_total)}</td></tr><tr><td>Discount</td><td>${moneyBD(doc.discount)}</td></tr><tr><td>Net Total</td><td><b>${moneyBD(net)}</b></td></tr>${!isInvoice?`<tr><td>Advance Received</td><td>${moneyBD(doc.advance)}</td></tr><tr><td>Balance Due</td><td><b>${moneyBD(doc.current_due??doc.due??Math.max(0,net-Number(doc.advance||0)))}</b></td></tr>`:''}</table>
  ${isInvoice?`<div class="subhead">Payments</div><table class="payments"><thead><tr><th>Date</th><th>Method</th><th>Amount</th></tr></thead><tbody>${payments||'<tr><td colspan="3" class="center">No payment received</td></tr>'}</tbody></table><table class="summary"><tr><td>Total Paid</td><td>${moneyBD(totalPaid)}</td></tr><tr><td>Due</td><td>${moneyBD(doc.due??Math.max(0,net-totalPaid))}</td></tr><tr><td>Other Due</td><td>${moneyBD(doc.other_due)}</td></tr><tr><td><b>Total Current Due</b></td><td><b>${moneyBD(currentDue)}</b></td></tr></table>`:''}
  <div class="words">In Words: ${htmlSafe(numberToWordsBD(net))} Taka Only.</div>${doc.notes?`<div class="notes"><b>Note:</b> ${htmlSafe(doc.notes)}</div>`:''}${paidStamp}
  </body></html>`;
  // Print inside a same-origin hidden iframe. This avoids opening a new tab/window,
  // so Chrome's popup blocker does not interrupt invoice or quotation printing.
  const oldFrame=document.getElementById('billing-print-frame');
  if(oldFrame) oldFrame.remove();
  const frame=document.createElement('iframe');
  frame.id='billing-print-frame';
  frame.title=`${isInvoice?'Invoice':'Quotation'} ${fileBaseName}`;
  frame.setAttribute('aria-hidden','true');
  frame.style.cssText='position:fixed;left:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
  document.body.appendChild(frame);
  const frameWindow=frame.contentWindow;
  const frameDoc=frame.contentDocument||frameWindow?.document;
  if(!frameWindow||!frameDoc){frame.remove();window.alert('Could not prepare the print document. Please try again.');return;}
  let cleaned=false;
  const originalPageTitle=document.title;
  let titleRestored=false;
  const restorePageTitle=()=>{if(titleRestored)return;titleRestored=true;document.title=originalPageTitle;};
  const cleanup=()=>{if(cleaned)return;cleaned=true;restorePageTitle();setTimeout(()=>frame.remove(),300);};
  frameWindow.onafterprint=cleanup;
  frameDoc.open();
  frameDoc.write(html);
  frameDoc.close();
  const finishPrint=async()=>{
    try{
      const images=Array.from(frameDoc.images);
      await Promise.all(images.map(img=>img.complete?Promise.resolve():new Promise(resolve=>{
        img.onload=resolve;img.onerror=resolve;
      })));
      if(frameDoc.fonts?.ready) await frameDoc.fonts.ready;
      // Chrome uses the top-level page title as the default Save as PDF filename.
      // Temporarily set it to the invoice/quotation serial number.
      document.title=fileBaseName;
      frameWindow.focus();
      frameWindow.print();
      // Restore the app title and remove the frame after printing.
      setTimeout(cleanup,120000);
    }catch(error){
      console.error('Invoice/quotation print failed:',error);
      cleanup();
      window.alert('Could not prepare the document for printing. Please try again.');
    }
  };
  frameWindow.onload=finishPrint;
  // The iframe may already have completed loading before onload is attached.
  if(frameDoc.readyState==='complete') setTimeout(finishPrint,0);
 }

 function openNew(type){resetForm();setDocType(type);setShowForm(true)}
 return <div className="billing-page"><div className="billing-toolbar"><div><h2>Quotation & Invoice Management</h2><p>Create branded quotations and invoices for all three companies.</p></div>{canCreate&&<div className="billing-actions"><button className="outline" onClick={()=>openNew('quotation')}>+ New Quotation</button><button className="primary" onClick={()=>openNew('invoice')}>+ New Invoice</button></div>}</div>
  <div className="billing-company-strip">{Object.values(BILLING_COMPANIES).map(c=><div className="billing-company-chip" key={c.key}><span style={{background:c.accent}}/>{c.name}</div>)}</div>
  {error&&<div className="error" style={{marginBottom:12}}>{error}</div>}
  {showForm&&<section className="panel billing-form-panel"><div className="panel-head"><div><h3>{editingDocId?'Edit':'Create'} {docType==='invoice'?'Invoice':'Quotation'}</h3><p>{editingDocId?'Update the saved document details. Document number will remain unchanged.':'Company, client and item details'}</p></div><button className="outline" onClick={()=>setShowForm(false)}>Close</button></div><form onSubmit={saveDocument}><div className="billing-form-grid">
   <label className="field"><span>Company</span><select disabled={Boolean(editingDocId)} value={companyKey} onChange={e=>setCompanyKey(e.target.value)}>{Object.values(BILLING_COMPANIES).map(c=><option key={c.key} value={c.key}>{c.name}</option>)}</select></label>
   <label className="field"><span>Document Type</span><select disabled={Boolean(editingDocId)} value={docType} onChange={e=>setDocType(e.target.value)}><option value="quotation">Quotation</option><option value="invoice">Invoice</option></select></label>
   <label className="field"><span>Client (optional link)</span><select value={clientId} onChange={e=>selectClient(e.target.value)}><option value="">Select client or type manually below</option>{clients.map(c=><option value={c.id} key={c.id}>{c.company_name}{c.contact_name?' — '+c.contact_name:''}</option>)}</select></label>
   <label className="field"><span>Project (optional)</span><select value={projectId} onChange={e=>selectProject(e.target.value)}><option value="">Select project</option>{projects.map(p=><option value={p.id} key={p.id}>{p.project_name}</option>)}</select></label>
   <label className="field"><span>Client Name *</span><input required value={clientName} onChange={e=>setClientName(e.target.value)}/></label><label className="field"><span>Phone</span><input value={clientPhone} onChange={e=>setClientPhone(e.target.value)}/></label>
   <label className="field"><span>Email</span><input type="email" value={clientEmail} onChange={e=>setClientEmail(e.target.value)}/></label><label className="field"><span>Document Date</span><input type="date" required value={docDate} onChange={e=>setDocDate(e.target.value)}/></label>
   <label className="field billing-wide"><span>Client Address</span><input value={clientAddress} onChange={e=>setClientAddress(e.target.value)}/></label>
  </div><div className="billing-items-head"><h3>Items / Job Details</h3><button type="button" className="outline" onClick={addItem}>+ Add Item</button></div><div className="billing-items-list">{items.map((item,i)=><div className="billing-item-row" key={i}><label className="field"><span>SL {i+1} · Description</span><input required value={item.description} onChange={e=>updateItem(i,'description',e.target.value)} placeholder="Sticker print / Wall branding"/></label><label className="field"><span>Size</span><input value={item.size} onChange={e=>updateItem(i,'size',e.target.value)} placeholder="2 x 13 ft"/></label><label className="field"><span>SFT</span><input type="number" min="0" step="0.01" value={item.sft} onChange={e=>updateItem(i,'sft',e.target.value)} placeholder="Optional"/></label><label className="field"><span>Qty</span><input type="number" min="0" step="1" value={item.qty} onChange={e=>updateItem(i,'qty',e.target.value)}/></label><label className="field"><span>Rate (৳)</span><input type="number" min="0" step="0.01" value={item.rate} onChange={e=>updateItem(i,'rate',e.target.value)}/></label><div className="billing-item-total"><small>Line Total</small><b>৳ {moneyBD((Number(item.sft)>0?Number(item.sft):1)*Number(item.qty||0)*Number(item.rate||0))}</b><button type="button" className="danger-btn" disabled={items.length===1} onClick={()=>setItems(rows=>rows.filter((_,j)=>j!==i))}>Remove</button></div></div>)}</div>
  <div className="billing-bottom-grid"><div className="field"><span>Discount (৳)</span><input type="number" min="0" value={discount} onChange={e=>setDiscount(e.target.value)}/></div>{docType==='invoice'?<><div className="field"><span>Advance / Total Paid (৳)</span><input type="number" min="0" value={paid} onChange={e=>{setPaid(e.target.value);setAdvance(e.target.value)}}/></div><div className="field"><span>Payment Date</span><input type="date" value={paymentDate} onChange={e=>setPaymentDate(e.target.value)}/></div><div className="field"><span>Payment Method</span><select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}><option>Cash</option><option>Bank Transfer</option><option>Mobile Banking</option><option>Cheque</option><option>Other</option></select></div><div className="field"><span>Other Due (৳)</span><input type="number" min="0" value={otherDue} onChange={e=>setOtherDue(e.target.value)}/></div></>:<div className="field"><span>Advance Received (৳)</span><input type="number" min="0" max={net} step="0.01" value={advance} onChange={e=>setAdvance(e.target.value)} placeholder="Enter advance amount"/></div>}</div>
  <div className="billing-summary"><div><span>Gross Total</span><b>৳ {moneyBD(gross)}</b></div><div><span>Discount</span><b>৳ {moneyBD(discount)}</b></div><div><span>Net Total</span><b>৳ {moneyBD(net)}</b></div>{docType==='invoice'?<><div><span>Total Paid</span><b>৳ {moneyBD(totalPaid)}</b></div><div><span>Due</span><b>৳ {moneyBD(due)}</b></div><div><span>Total Current Due</span><b>৳ {moneyBD(currentDue)}</b></div></>:<><div><span>Advance Received</span><b>৳ {moneyBD(advance)}</b></div><div><span>Balance Due</span><b>৳ {moneyBD(due)}</b></div></>}</div>
  <label className="field billing-wide"><span>Note / Terms</span><textarea value={notes} onChange={e=>setNotes(e.target.value)} rows="2" placeholder="Optional notes or quotation terms"/></label><div className="billing-form-footer"><span>Prepared By: <b>{currentUser}</b> · {editingDocId?'Existing document number will be kept.':'Date & document number will be generated automatically.'}</span><button className="primary" disabled={saving}>{saving?(editingDocId?'Updating…':'Saving…'):`${editingDocId?'Update':'Save'} ${docType==='invoice'?'Invoice':'Quotation'}`}</button></div></form></section>}
  <section className="panel"><div className="panel-head"><div><h3>Saved Documents</h3><p>Latest 100 quotations and invoices</p></div><button className="outline" onClick={refresh}>Refresh</button></div>{loading?<p>Loading documents…</p>:docs.length?<div className="table-wrap"><table><thead><tr><th>DOCUMENT</th><th>COMPANY</th><th>CLIENT</th><th>DATE</th><th>NET TOTAL</th><th>DUE</th><th>ACTION</th></tr></thead><tbody>{docs.map(d=><tr key={d.id}><td><b>{d.document_number}</b><small>{d.document_type==='invoice'?'Invoice':'Quotation'}</small></td><td>{d.company_name||d.company_snapshot?.name||BILLING_COMPANIES[d.company_key]?.name}</td><td>{d.client_name}</td><td>{d.document_date}</td><td>৳ {moneyBD(d.net_total)}</td><td>৳ {moneyBD(d.current_due??d.due)}</td><td><div style={{display:'flex',gap:6,flexWrap:'wrap'}}><button className="outline" onClick={()=>printDocument(d)}><Printer size={14}/> Print / PDF</button>{canCreate&&<button className="outline" onClick={()=>editBillingDocument(d)} disabled={saving}><Pencil size={14}/> Edit</button>}{isSuperAdmin&&<button className="danger-btn" onClick={()=>deleteBillingDocument(d)} disabled={saving}><Trash2 size={14}/> Delete</button>}</div></td></tr>)}</tbody></table></div>:<Empty text="No quotations or invoices created yet."/>}</section>
 </div>
}
function numberToWordsBD(num){
 const n=Math.round(Number(num||0));if(!n)return 'Zero';const ones=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];const tens=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];const under100=x=>x<20?ones[x]:tens[Math.floor(x/10)]+(x%10?' '+ones[x%10]:'');const under1000=x=>(x>=100?ones[Math.floor(x/100)]+' Hundred'+(x%100?' '+under100(x%100):''):under100(x));let x=n,parts=[];for(const [v,l] of [[10000000,'Crore'],[100000,'Lakh'],[1000,'Thousand'],[1,'']]){if(x>=v){const q=Math.floor(x/v);parts.push(under1000(q)+(l?' '+l:''));x%=v}}return parts.join(' ');
}

function PerformanceView({projects,employees}){
 const today=new Date().toISOString().slice(0,10);
 const isCompleted=p=>p.status==='handover_completed'||String(p.status_label||'').toLowerCase().includes('handover done');
 const isCancelled=p=>p.status==='cancelled'||String(p.status_label||'').toLowerCase().includes('cancel');
  const isOnHold=p=>p.status==='hold'||String(p.status_label||'').toLowerCase()==='hold';
 const isOverdue=p=>!!p.deadline_date&&p.deadline_date<today&&!isCompleted(p)&&!isCancelled(p)&&!isOnHold(p);
 const employeeRows=employees.map(e=>{
  const assigned=projects.filter(p=>p.assigned_designer_name===e.full_name||p.assigned_pasting_name===e.full_name||p.assigned_marketing_name===e.full_name);
  const completed=assigned.filter(isCompleted),cancelled=assigned.filter(isCancelled);
  const active=assigned.filter(p=>!isCompleted(p)&&!isCancelled(p)&&!isOnHold(p)),overdue=assigned.filter(isOverdue);
  const avg=assigned.length?Math.round(assigned.reduce((sum,p)=>sum+Number(p.progress||0),0)/assigned.length):0;
  return {employee:e,assigned,completed,cancelled,active,overdue,avg};
 }).filter(x=>x.assigned.length);
 const ranked=[...employeeRows].sort((a,b)=>b.completed.length-a.completed.length||b.avg-a.avg||b.assigned.length-a.assigned.length);
 const completedTotal=projects.filter(isCompleted).length;
 const activeTotal=projects.filter(p=>!isCompleted(p)&&!isCancelled(p)&&!isOnHold(p)).length;
  const onHoldTotal=projects.filter(isOnHold).length;
 const cancelledTotal=projects.filter(isCancelled).length;
 const overdueTotal=projects.filter(isOverdue).length;
 const average=projects.length?Math.round(projects.reduce((sum,p)=>sum+Number(p.progress||0),0)/projects.length):0;
 const fmt=d=>d?new Date(d+'T12:00:00').toLocaleDateString('en-GB'):'—';
 return <div className="performance-page">
  <div className="stats">
   <Stat icon={FolderKanban} label="Assigned Projects" value={projects.length} note="All project records" color="blue"/>
   <Stat icon={CheckCircle2} label="Completed" value={completedTotal} note="Handover completed" color="green"/>
   <Stat icon={Clock3} label="Pending / Active" value={activeTotal} note="Not completed or cancelled" color="orange"/>
   <Stat icon={AlertCircle} label="On Hold" value={onHoldTotal} note="Temporarily paused" color="purple"/><Stat icon={AlertCircle} label="Cancelled" value={cancelledTotal} note="Cancelled projects" color="purple"/>
  </div>
  <div className="stats">
   <Stat icon={ChartNoAxesCombined} label="Average Progress" value={average+'%'} note="Across all projects" color="blue"/>
   <Stat icon={AlertCircle} label="Overdue Active" value={overdueTotal} note="Past deadline, not completed" color="orange"/>
   <Stat icon={Users} label="Employees with Work" value={employeeRows.length} note="At least one assigned project" color="green"/>
  </div>
  <section className="panel" style={{marginBottom:20}}>
   <div className="panel-head"><div><h3>Employee Performance Ranking</h3><p>Ranked by completed projects, then average project progress</p></div></div>
   <div className="table-wrap"><table><thead><tr><th>RANK</th><th>EMPLOYEE</th><th>ASSIGNED</th><th>COMPLETED</th><th>ACTIVE</th><th>CANCELLED</th><th>AVG. PROGRESS</th><th>OVERDUE</th></tr></thead><tbody>
    {ranked.map((r,i)=><tr key={r.employee.id}><td><b>#{i+1}</b></td><td><b>{r.employee.full_name}</b><small>{String(r.employee.role||'').replaceAll('_',' ')}</small></td><td>{r.assigned.length}</td><td><span className="pill done">{r.completed.length}</span></td><td>{r.active.length}</td><td>{r.cancelled.length}</td><td><div className="progress"><i style={{width:r.avg+'%'}}/></div><small>{r.avg}%</small></td><td>{r.overdue.length? <span style={{color:'#dc2626',fontWeight:700}}>{r.overdue.length}</span>:'0'}</td></tr>)}
   </tbody></table>{!ranked.length&&<Empty text="No employee project assignments found yet."/>}</div>
  </section>
  <section className="panel" style={{marginBottom:20}}>
   <div className="panel-head"><div><h3>Employee Workload & Delivery Tracking</h3><p>Assigned project status, progress and planned dates</p></div></div>
   <div className="table-wrap"><table><thead><tr><th>EMPLOYEE</th><th>PROJECT</th><th>ROLE IN PROJECT</th><th>STATUS</th><th>PROGRESS</th><th>START DATE</th><th>DEADLINE</th><th>HANDOVER</th></tr></thead><tbody>
    {employeeRows.flatMap(r=>r.assigned.map(p=>{
     const designer=p.assigned_designer_name===r.employee.full_name;
     const pasting=p.assigned_pasting_name===r.employee.full_name;
     const marketing=p.assigned_marketing_name===r.employee.full_name;
     const roles=[designer?'Designer':null,pasting?'Pasting / Installation':null,marketing?'Marketing Officer':null].filter(Boolean).join(' / ');
     return <tr key={r.employee.id+'-'+p.id}><td><b>{r.employee.full_name}</b></td><td>{p.project_name||'—'}</td><td>{roles||'—'}</td><td><span className={'pill '+(isCompleted(p)?'done':'work')}>{p.status_label||enumToStatus(p.status)}</span>{isOverdue(p)&&<small style={{color:'#dc2626',fontWeight:700}}>OVERDUE</small>}</td><td>{Number(p.progress||0)}%</td><td>{fmt(p.start_date)}</td><td>{fmt(p.deadline_date)}</td><td>{fmt(p.handover_date)}</td></tr>
    }))}
   </tbody></table>{!employeeRows.length&&<Empty text="No assigned work to track yet."/>}</div>
   <div className="notice" style={{margin:14}}>Delivery tracking uses the saved deadline and handover dates. Actual on-time delivery cannot be calculated reliably because the system does not currently store a separate actual completion date.</div>
  </section>
 </div>
}

function ReportsView({projects,employees,clients,due,showPayments,period,setPeriod,date,setDate}){
 const range=useMemo(()=>{const d=new Date(date+'T12:00:00');let start=new Date(d),end=new Date(d);if(period==='weekly'){const day=(d.getDay()+6)%7;start.setDate(d.getDate()-day);end.setDate(start.getDate()+6)}else{start=new Date(d.getFullYear(),d.getMonth(),1);end=new Date(d.getFullYear(),d.getMonth()+1,0)}start.setHours(0,0,0,0);end.setHours(23,59,59,999);return {start,end}},[period,date]);
 const inRange=p=>{const raw=p.created_at||p.start_date;if(!raw)return false;const d=new Date(raw);return d>=range.start&&d<=range.end};
 const scoped=projects.filter(inRange);const completed=p=>String(p.status_label||'').toLowerCase().includes('handover done')||p.status==='handover_completed';const cancelled=p=>String(p.status_label||'').toLowerCase().includes('cancel')||p.status==='cancelled';const onHold=p=>String(p.status_label||'').toLowerCase()==='hold'||p.status==='hold';
 const employeeStats=employees.map(e=>{const assigned=scoped.filter(p=>p.assigned_designer_name===e.full_name||p.assigned_pasting_name===e.full_name||p.assigned_marketing_name===e.full_name);return {name:e.full_name,role:e.role,completed:assigned.filter(completed).length,cancelled:assigned.filter(cancelled).length,total:assigned.length}}).filter(e=>e.total||e.completed||e.cancelled);
 function downloadPDF(){
  const title=period==='weekly'?'Weekly Project Report':'Monthly Project Report';
  const fmt=d=>d.toLocaleDateString('en-GB');
  const rows=employeeStats.map(e=>`<tr><td>${e.name}</td><td>${e.role.replaceAll('_',' ')}</td><td>${e.total}</td><td>${e.completed}</td><td>${e.cancelled}</td></tr>`).join('');
  const plist=scoped.map(p=>`<tr><td>${p.project_name||''}</td><td>${p.clients?.contact_name||p.clients?.company_name||''}</td><td>${p.assigned_designer_name||'—'}</td><td>${p.assigned_pasting_name||'—'}</td><td>${p.assigned_marketing_name||'—'}</td><td>${p.client_reference_name||'—'}</td><td>${p.status_label||p.status||''}</td><td>${p.progress||0}%</td></tr>`).join('');
  const reportHtml=`<!doctype html><html><head><title>${title}</title><style>body{font:12px Arial;color:#142b55;padding:28px}header{display:flex;align-items:center;border-bottom:3px solid #f97316;padding-bottom:15px;margin-bottom:20px}header img{height:58px;max-width:260px;object-fit:contain}header div{margin-left:auto;text-align:right}h2{margin:18px 0 8px;color:#142b55}table{width:100%;border-collapse:collapse;margin:10px 0 22px}th{background:#142b55;color:#fff}td,th{border:1px solid #d8dfeb;padding:8px;text-align:left} .metrics{display:flex;gap:12px;margin:15px 0}.metrics div{border:1px solid #d8dfeb;padding:12px;flex:1}.note{color:#64748b}footer{margin-top:30px;border-top:1px solid #ddd;padding-top:10px}</style></head><body><header><img src="${location.origin}/logo-color.png"><div><b>INNOVATION MEDIA</b><br>${title}<br>${fmt(range.start)} – ${fmt(range.end)}</div></header><div class="metrics"><div>Total projects<br><b>${scoped.length}</b></div><div>Completed<br><b>${scoped.filter(completed).length}</b></div><div>On Hold<br><b>${scoped.filter(onHold).length}</b></div><div>Cancelled<br><b>${scoped.filter(cancelled).length}</b></div></div><h2>Employee Performance</h2><table><thead><tr><th>Employee</th><th>Role</th><th>Assigned</th><th>Completed</th><th>Cancelled</th></tr></thead><tbody>${rows||'<tr><td colspan="5">No employee assignments</td></tr>'}</tbody></table><h2>Project Details</h2><table><thead><tr><th>Project</th><th>Client</th><th>Designer</th><th>Pastingman</th><th>Marketing Officer</th><th>Client Reference</th><th>Status</th><th>Progress</th></tr></thead><tbody>${plist||'<tr><td colspan="8">No projects in this period</td></tr>'}</tbody></table><footer>© 2026 Ashik Al Asad. All Rights Reserved.</footer></body></html>`;
  const frame=document.createElement('iframe');
  frame.setAttribute('title',title);
  frame.style.position='fixed';
  frame.style.right='0';
  frame.style.bottom='0';
  frame.style.width='1px';
  frame.style.height='1px';
  frame.style.border='0';
  frame.style.opacity='0';
  frame.style.pointerEvents='none';
  let printed=false;
  const cleanup=()=>{if(frame.parentNode)frame.parentNode.removeChild(frame)};
  frame.onload=()=>{
   if(printed)return;
   printed=true;
   const printWindow=frame.contentWindow;
   if(!printWindow){cleanup();alert('Could not open the print view. Please try again.');return;}
   printWindow.onafterprint=()=>setTimeout(cleanup,300);
   printWindow.focus();
   setTimeout(()=>{try{printWindow.print();setTimeout(cleanup,60000)}catch(err){cleanup();alert('Could not start report printing. Please try again.')}},300);
  };
  document.body.appendChild(frame);
  const frameDoc=frame.contentDocument||frame.contentWindow?.document;
  if(!frameDoc){cleanup();alert('Could not prepare the report. Please try again.');return;}
  frameDoc.open();
  frameDoc.write(reportHtml);
  frameDoc.close();
 }
 return <><div className="stats"><Stat icon={FolderKanban} label="Projects" value={projects.length} note="Total records" color="blue"/>{showPayments&&<Stat icon={Wallet} label="Outstanding Due" value={'৳ '+due.toLocaleString()} note="Calculated from billing" color="purple"/>}<Stat icon={Users} label="Clients" value={clients.length} note="Client records" color="orange"/></div><section className="panel report-panel"><div className="section-head"><div><h2>Weekly / Monthly Reports</h2><p>Download a printable PDF with employee performance and project summary.</p></div></div><div className="report-controls"><select value={period} onChange={e=>setPeriod(e.target.value)}><option value="weekly">Weekly Report</option><option value="monthly">Monthly Report</option></select><input type="date" value={date} onChange={e=>setDate(e.target.value)}/><button className="primary" onClick={downloadPDF}>Download PDF</button></div><div className="report-preview"><b>{period==='weekly'?'Weekly':'Monthly'} Summary</b><span>{scopedCount(projects,range)} projects in selected period</span><span>{scoped.filter(p=>p.status==='hold'||p.status_label==='Hold').length} projects on hold</span><span>{employeeStats.length} employees with assigned projects</span></div></section></>
}
function getGreeting(date){const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dhaka',hour:'2-digit',hour12:false}).format(date));if(hour>=5&&hour<12)return 'Good Morning';if(hour>=12&&hour<16)return 'Good Afternoon';if(hour>=16&&hour<19)return 'Good Evening';return 'Good Night'}
function getRoleLabel(role,isSuperAdmin=false){if(isSuperAdmin||role==='super_admin')return 'Graphics Designer · Super Admin';const labels={boss:'Boss',chief_designer:'Chief Designer',graphics_designer:'Graphics Designer',marketing:'Marketing Officer',operations:'Operations Officer',pasting:'Pasting / Installation',account_manager:'Account Manager'};return labels[role]||'Team Member'}
function getRoleGreeting(role,isSuperAdmin=false){if(isSuperAdmin||role==='super_admin')return 'A designer’s eye, a creative mind, and a leader’s vision — let’s make something remarkable today.';const greetings={boss:'Lead the team with clarity. Here is your workspace overview.',chief_designer:'Turn bold ideas into beautiful realities. Your design team is ready.',graphics_designer:'Your creativity turns ideas into visual stories. Keep creating something amazing!',marketing:'Build connections, grow opportunities, and move projects forward.',operations:'Keep every operation running smoothly. Your coordination makes it happen.',pasting:'Every precise finish brings the design to life. Your work matters!',account_manager:'Build strong client relationships and keep every account on track.'};return greetings[role]||'Here’s what’s happening across your projects today.'}

function scopedCount(projects,range){return projects.filter(p=>{const d=new Date(p.created_at||p.start_date||0);return d>=range.start&&d<=range.end}).length}
function Stat({icon:Icon,label,value,note,color,onClick}){return <div className={`stat dashboard-stat tone-${color||'blue'}`} role={onClick?'button':undefined} tabIndex={onClick?0:undefined} onClick={onClick} onKeyDown={onClick?(e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onClick()}}):undefined} title={onClick?`View ${label} projects`:undefined} style={onClick?{cursor:'pointer',transition:'transform .15s, box-shadow .15s'}:undefined}><div className={`stat-icon ${color}`}><Icon size={20}/></div><div className="stat-copy"><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div></div>}
function RecentProjectCards({rows,onEdit,onHistory}){
 return <div className="recent-project-cards">{rows.map(p=>{
  const dueDate=p.deadline_date||p.handover_date||'';
  const progress=Math.max(0,Math.min(100,Number(p.progress||0)));
  const overdue=dueDate&&dueDate<new Date().toISOString().slice(0,10);
  return <article className="recent-project-row" key={p.id}>
   <div className="rpr-main"><div className="rpr-title"><b>{p.project_name||'Untitled Project'}</b><small>{p.clients?.company_name||p.clients?.contact_name||'Client not set'}</small></div><span className={`pill ${overdue?'hold':'work'}`}>{p.status_label||enumToStatus(p.status)}</span></div>
   <div className="rpr-progress"><div className="rpr-track"><i style={{width:`${progress}%`}}/></div><b>{progress}%</b></div>
   <div className="rpr-meta"><span className={overdue?'rpr-overdue':''}>{overdue?'Overdue':`Due ${dueDate||'—'}`}</span><span>{p.priority||'Normal'} priority</span></div>
   <div className="rpr-actions">{whatsappLink(p.clients?.whatsapp)&&<a className="rpc-whatsapp" href={whatsappLink(p.clients.whatsapp)} target="_blank" rel="noreferrer" title="WhatsApp client" aria-label="WhatsApp client"><MessageCircle size={14}/></a>}{onEdit&&<button className="outline" onClick={()=>onEdit(p)}><Pencil size={13}/> Edit</button>}<button className="outline" onClick={()=>onHistory?.(p)}>History</button></div>
  </article>
 })}{!rows.length&&<Empty text="No running projects right now."/>}</div>
}
function ProjectTimelineChart({rows,now}){
 const [compactViewport,setCompactViewport]=useState(()=>typeof window!=='undefined'&&window.innerWidth<=760);
 const chartWrapRef=useRef(null);
 const [measuredChartWidth,setMeasuredChartWidth]=useState(760);
 useEffect(()=>{const update=()=>setCompactViewport(window.innerWidth<=760);window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update)},[]);
 useEffect(()=>{
  const node=chartWrapRef.current;
  if(!node||typeof ResizeObserver==='undefined')return;
  const observer=new ResizeObserver(entries=>{
   const next=Math.round(entries[0]?.contentRect?.width||0);
   if(next>0)setMeasuredChartWidth(current=>current===next?current:next);
  });
  observer.observe(node);
  return()=>observer.disconnect();
 },[]);
 const parseDate=value=>{
  if(!value)return null;
  const raw=String(value).trim();
  const datePart=raw.slice(0,10);
  const d=new Date(`${datePart}T12:00:00`);
  return Number.isNaN(d.getTime())?null:d;
 };
 const data=rows.map(p=>{
  const deadline=parseDate(p.deadline_date);
  const handover=parseDate(p.handover_date);
  return {
   project:p,
   start:parseDate(p.start_date)||parseDate(p.created_at),
   end:deadline||handover,
   endType:deadline?'Deadline':'Handover'
  };
 }).filter(x=>x.start&&x.end).slice(0,7);
 if(!data.length)return <div className="timeline-empty">No running projects with start and deadline dates yet.</div>;
 const width=compactViewport?Math.max(320,measuredChartWidth):760,height=compactViewport?260:230,left=48,right=18,top=14,bottom=22,plotW=width-left-right,plotH=height-top-bottom;
 const all=data.flatMap(x=>[x.start.getTime(),x.end.getTime()]);
 let min=Math.min(...all),max=Math.max(...all);
 if(min===max){min-=86400000;max+=86400000}
 const x=i=>left+(data.length===1?plotW/2:i*plotW/(data.length-1));
 const y=t=>top+plotH-(t-min)/(max-min)*plotH;
 const pointsStart=data.map((d,i)=>({x:x(i),y:y(d.start.getTime()),date:d.start,project:d.project}));
 const pointsEnd=data.map((d,i)=>({x:x(i),y:y(d.end.getTime()),date:d.end,project:d.project,endType:d.endType}));
 const smooth=pts=>pts.map((p,i)=>i===0?`M ${p.x} ${p.y}`:`C ${pts[i-1].x+(p.x-pts[i-1].x)/2} ${pts[i-1].y}, ${pts[i-1].x+(p.x-pts[i-1].x)/2} ${p.y}, ${p.x} ${p.y}`).join(' ');
 const area=`${smooth(pointsStart)} ${pointsEnd.slice().reverse().map(p=>`L ${p.x} ${p.y}`).join(' ')} Z`;
 const dateLabel=d=>d.toLocaleDateString('en-GB',{day:'2-digit',month:'short'});
 const urgency=end=>{
  const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const days=Math.ceil((new Date(end.getFullYear(),end.getMonth(),end.getDate())-today)/86400000);
  return days<0?{label:'Overdue',color:'#dc4545'}:days<=2?{label:'Critical',color:'#dc4545'}:days<=4?{label:'High',color:'#f47b20'}:days<=7?{label:'Medium',color:'#e2ad36'}:{label:'Normal',color:'#16a36a'};
 };
 const ticks=Array.from({length:4},(_,i)=>min+(max-min)*i/3);
 return <div className="timeline-chart-wrap" ref={chartWrapRef}>
  <div className="timeline-legend"><span><i className="timeline-start-dot"/>Start Date</span><span><i className="timeline-end-dot"/>Deadline / Handover</span><span className="timeline-urgency-note">End markers show deadline urgency</span></div>
  <svg className="timeline-chart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio={compactViewport?"none":"xMidYMid meet"} role="img" aria-label="Running project start and deadline timeline">
   <defs><linearGradient id="timelineArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#f47b20" stopOpacity=".20"/><stop offset="100%" stopColor="#16a36a" stopOpacity=".04"/></linearGradient></defs>
   {ticks.map((t,i)=><g key={i}><line x1={left} y1={y(t)} x2={width-right} y2={y(t)} stroke="#e9eef5" strokeDasharray="4 5"/><text x={left-8} y={y(t)+4} textAnchor="end" fontSize={compactViewport?14:10} fill="#8290a6">{dateLabel(new Date(t))}</text></g>)}
   <path className="timeline-area-draw" d={area} fill="url(#timelineArea)"/>
   <path className="timeline-line-draw timeline-line-start" pathLength="1" d={smooth(pointsStart)} fill="none" stroke="#16a36a" strokeWidth="3" strokeLinecap="round"/>
   <path className="timeline-line-draw timeline-line-end" pathLength="1" d={smooth(pointsEnd)} fill="none" stroke="#f47b20" strokeWidth="3" strokeLinecap="round"/>
   {pointsStart.map((p,i)=><g key={`s-${i}`}><circle className="timeline-point-motion" style={{"--point-delay":`${650+i*110}ms`}} cx={p.x} cy={p.y} r="4" fill="#16a36a" stroke="#fff" strokeWidth="2"><title>{p.project.project_name} · Start: {dateLabel(p.date)}</title></circle></g>)}
   {pointsEnd.map((p,i)=>{const u=urgency(p.date);return <g key={`e-${i}`}><circle className="timeline-point-motion" style={{"--point-delay":`${760+i*110}ms`}} cx={p.x} cy={p.y} r="5" fill={u.color} stroke="#fff" strokeWidth="2"><title>{p.project.project_name} · {p.endType}: {dateLabel(p.date)} · {u.label}</title></circle></g>})}
  </svg>
  <div className="timeline-project-strip">{data.map((d,i)=>{const u=urgency(d.end);return <div className="timeline-project-card-motion" style={{"--card-delay":`${1050+i*75}ms`}} key={d.project.id||i} title={`${d.project.project_name||'Project'} · ${d.endType}: ${dateLabel(d.end)} · ${u.label}`}><b>{d.project.project_name||'Untitled Project'}</b><small className="timeline-project-date">{d.endType}: {dateLabel(d.end)}</small><span style={{color:u.color}}>{u.label}</span></div>})}</div>
 </div>
}
function ProjectTable({rows,empty,onEdit,onHistory,onDelete}){return <div className="table-wrap project-table-wrap"><table className="project-table"><thead><tr><th>PROJECT</th><th>CLIENT</th><th>STATUS</th><th>PROGRESS</th><th>DEADLINE / HANDOVER</th><th>PRIORITY · REVISIONS</th><th>ACTION</th></tr></thead><tbody>{rows.map(p=><tr key={p.id}><td><b>{p.project_name}</b><small><MapPin size={12}/>{p.project_location||'Location not set'}</small><small>Designer: {p.assigned_designer_name||'—'} · Pasting: {p.assigned_pasting_name||'—'} · Marketing: {p.assigned_marketing_name||'—'}</small><small>Client Reference: {p.client_reference_name||'—'}</small></td><td><div style={{display:'flex',alignItems:'center',gap:8,minWidth:0}}><div style={{display:'flex',flexDirection:'column',minWidth:0}}><b>{p.clients?.contact_name?.trim()||p.clients?.company_name||'—'}</b>{p.clients?.contact_name?.trim()&&p.clients?.company_name&&<small>{p.clients.company_name}</small>}</div>{whatsappLink(p.clients?.whatsapp)&&<a href={whatsappLink(p.clients.whatsapp)} target="_blank" rel="noreferrer" title={`WhatsApp ${p.clients?.contact_name||p.clients?.company_name||'client'}`} aria-label={`WhatsApp ${p.clients?.contact_name||p.clients?.company_name||'client'}`} style={{display:'inline-flex',alignItems:'center',justifyContent:'center',flex:'0 0 30px',width:30,height:30,borderRadius:8,background:'#e8f8ee',color:'#128c4a',textDecoration:'none'}}><MessageCircle size={17}/></a>}</div></td><td><span className={`pill ${p.status_label==='Project Handover Done'?'done':(p.status==='hold'||p.status_label==='Hold')?'hold':'work'}`} style={(p.status==='hold'||p.status_label==='Hold')?{background:'#fff1d6',color:'#9a5b00',border:'1px solid #f4cf83',fontWeight:700}:undefined}>{p.status_label||enumToStatus(p.status)}</span>{p.status_comment&&<small>{p.status_comment}</small>}</td><td><div className="progress"><i style={{width:`${p.progress||0}%`}}/></div><small>{p.progress||0}%</small></td><td><small>Deadline: {p.deadline_date||'—'}</small><small>Handover: {p.handover_date||'—'}</small>{p.deadline_date&&p.status!=='handover_completed'&&p.status!=='cancelled'&&p.deadline_date<new Date().toISOString().slice(0,10)&&<small style={{color:'#dc2626',fontWeight:700}}>OVERDUE</small>}</td><td><small><b>{p.priority||'Normal'}</b></small><small>{Number(p.revision_count||0)} revision(s)</small></td><td><div style={{display:"flex",gap:6}}>{onEdit&&<button className="outline" onClick={()=>onEdit(p)}><Pencil size={14}/> Edit</button>}<button className="outline" onClick={()=>onHistory?.(p)}>History</button>{onDelete&&<button className="danger-btn" onClick={()=>onDelete(p)} title="Delete project"><Trash2 size={14}/> Delete</button>}</div></td></tr>)}</tbody></table>{!rows.length&&<Empty text={empty||'No records found.'}/>}</div>}
function Empty({text}){return <div className="empty"><FolderKanban size={28}/><p>{text}</p></div>}
function VCardSocialIcon({type}){
 const common={width:27,height:27,viewBox:'0 0 24 24',fill:'currentColor','aria-hidden':true,focusable:'false'};
 if(type==='facebook')return <svg {...common}><path d="M13.4 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.5 1.6-1.5h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.2v3.2H10V21z"/></svg>;
 if(type==='instagram')return <svg {...common}><path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.25-3.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z"/></svg>;
 if(type==='linkedin')return <svg {...common}><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.35V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.26 2.37 4.26 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0Z"/></svg>;
 if(type==='behance')return <svg {...common}><path d="M0 4.4804V19.243h7.1554c.6613 0 1.3078-.0832 1.9297-.248.6288-.1654 1.1905-.4203 1.6792-.7661.485-.3431.8784-.788 1.1677-1.3369.2862-.542.4294-1.187.4294-1.9354 0-.9232-.219-1.7109-.6675-2.369-.446-.6542-1.1187-1.1139-2.0274-1.3746.6674-.3161 1.1658-.7227 1.506-1.2177.3371-.4967.5058-1.1174.5058-1.8607 0-.6873-.1127-1.2677-.3375-1.7318-.2306-.4709-.552-.8452-.9632-1.1266-.4176-.2808-.912-.4857-1.4912-.6085-.5827-.1261-1.22-.1872-1.9264-.1872zm15.6674.9903v1.4567h5.9844V5.4707zM3.2509 6.9947h3.0407c.2873 0 .508.134.716.2595.2096.1205.3754.293.501.5132.1208.2203.1806.5038.1806.8474 0 .6189-.1811 1.0702-.5551 1.3426-.3778.2775-.8543.4147-1.4304.4147H3.2509zm15.545 1.2564c-.819 0-1.5587.1462-2.2294.436-.6705.2904-1.2463.6875-1.7318 1.1915-.4846.5011-.8535 1.0986-1.12 1.7909-.2612.69-.3942 1.4366-.3942 2.236 0 .8268.1284 1.5891.3835 2.2786.258.6923.6198 1.2822 1.0856 1.781.478.4966 1.046.8788 1.726 1.1497.6803.2693 1.438.4048 2.2803.4048 1.208 0 2.2446-.2771 3.0949-.8326.8599-.5528 1.4902-1.471 1.9058-2.7574h-2.585c-.1.3307-.359.649-.784.9467-.4295.2988-.9417.4492-1.534.4492-.8233 0-1.4588-.2168-1.8985-.6462-.441-.4294-.7267-1.2289-.7267-2.0742h7.713c.055-.829-.012-1.6218-.2045-2.3797-.1935-.7604-.5033-1.4365-.9393-2.029-.4355-.593-.9904-1.0667-1.667-1.416-.6788-.3543-1.4703-.5288-2.3747-.5288zm-.0887 2.217c.7209 0 1.3126.2092 1.6612.5954.3503.389.6065.943.6766 1.6915h-4.7766c.013-.2085.058-.4444.1339-.7045.0749-.2668.2039-.5164.3933-.753.1905-.2326.4402-.431.744-.5896.3109-.1608.6986-.2397 1.1676-.2397Z"/></svg>;
 if(type==='whatsapp')return <svg {...common}><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.347-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>;
 if(type==='email')return <svg {...common}><path d="M2 4h20v16H2zM3 5l9 7 9-7" fill="none" stroke="currentColor" strokeWidth="1.8"/></svg>;
 if(type==='call')return <svg {...common}><path d="M21 16.5v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 1.1 3.7 2 2 0 0 1 3.1 1.5h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L7 9.5a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2.1Z"/></svg>;
 return <svg {...common}><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2a8 8 0 0 1 7.75 6H4.25A8 8 0 0 1 12 4Zm-8 8h16a8 8 0 0 1-16 0Z"/></svg>;
}
function PublicEmployeeProfile(){
 const slug=decodeURIComponent(new URLSearchParams(window.location.search).get('employee')||'');
 const [profile,setProfile]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{let alive=true;(async()=>{const {data,error}=await supabase.from('employee_public_profiles').select('*').eq('slug',slug).eq('is_published',true).maybeSingle();if(!alive)return;if(error)setError('Profile is temporarily unavailable.');else if(!data)setError('This employee profile is not available.');else setProfile(data);setLoading(false)})();return()=>{alive=false}},[slug]);
 if(loading)return <div className="im-vcard-loading">Loading employee profile…</div>;
 if(error||!profile)return <div className="im-vcard-unavailable"><b>Innovation Media</b><h2>Profile unavailable</h2><p>{error||'This profile is not published.'}</p></div>;
 const fullName=[profile.first_name,profile.last_name].filter(Boolean).join(' ')||'Team Member';
 const firstName=profile.first_name||fullName.split(' ')[0];
 const lastName=profile.last_name||fullName.split(' ').slice(1).join(' ');
 const links=[['Email',profile.email?`mailto:${profile.email}`:'','email'],['Facebook',profile.facebook,'facebook'],['Instagram',profile.instagram,'instagram'],['LinkedIn',profile.linkedin,'linkedin'],['Behance',profile.behance,'behance'],['Website',profile.website,'website'],['Call',profile.phone?`tel:${profile.phone}`:'','call'],['WhatsApp',profile.whatsapp?`https://wa.me/${profile.whatsapp.replace(/\D/g,'')}`:'','whatsapp']].filter(x=>x[1]);
 const url=window.location.href;const qr=`https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(url)}`;
 const vcard=`BEGIN:VCARD\nVERSION:3.0\nFN:${fullName}\nTITLE:${profile.designation||''}\nORG:Innovation Media\nTEL:${profile.phone||''}\nEMAIL:${profile.email||''}\nURL:${url}\nEND:VCARD`;
 return <main className="im-public-vcard">
  <section className="im-vcard-artboard" aria-label={`${fullName} · Innovation Media digital employee card`}>
   <img className="im-vcard-master-art" src="/employee-vcard-master.svg" alt="" />
   <div className="im-vcard-art-photo">{profile.avatar_url?<img src={profile.avatar_url} alt={fullName}/>:<span>{firstName.charAt(0)}</span>}</div>
   <div className="im-vcard-art-first">{firstName}</div>
   {lastName&&<div className="im-vcard-art-last">{lastName}</div>}
   <div className="im-vcard-art-designation">{profile.designation||'Team Member'}</div>
   <div className="im-vcard-art-department">{profile.department||'Innovation Media'}</div>
   <div className="im-vcard-art-employee-label">Employee ID</div>
   <div className="im-vcard-art-employee-id">{profile.employee_code||'—'}</div>
  </section>
  {links.length>0&&<nav className="im-vcard-social">{links.map(([label,href,type])=><a href={href} key={label} target={href.startsWith('http')?'_blank':undefined} rel="noreferrer" aria-label={label}><b><VCardSocialIcon type={type}/></b><span>{label}</span></a>)}</nav>}
  {profile.bio&&<section className="im-vcard-about"><span>ABOUT ME</span><p>{profile.bio}</p></section>}
  <section className="im-vcard-details"><h2>Employee Information</h2><div className="im-vcard-detail-grid">{[['Employee ID',profile.employee_code],['Designation',profile.designation],['Department',profile.department],['Blood Group',profile.blood_group],['Contact',profile.phone],['Email',profile.email],['Joining Date',profile.joining_date],['Date of Birth',profile.date_of_birth]].filter(x=>x[1]).map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b></div>)}</div></section>
  <section className="im-vcard-actions"><div className="im-vcard-qr"><img src={qr} alt="Scan to open employee profile"/><small>SCAN TO VIEW PROFILE</small></div><div className="im-vcard-action-buttons"><button onClick={()=>navigator.share?.({title:fullName+' · Innovation Media',url})}>↗ Share Profile</button><a href={`data:text/vcard;charset=utf-8,${encodeURIComponent(vcard)}`} download={`${profile.slug}.vcf`}>↓ Save Contact</a></div></section>
  {profile.ceo_signature_url&&<section className="im-vcard-signature"><img src={profile.ceo_signature_url} alt="CEO signature"/><span>Chief Executive Officer · Innovation Media</span></section>}
  <footer className="im-vcard-footer"><b>INNOVATION MEDIA PMS</b><span>Digital Employee Profile System</span><small>Designed &amp; Developed by Ashik Al Asad</small></footer>
 </main>;
}
const isPublicEmployeeRoute=Boolean(new URLSearchParams(window.location.search).get('employee'));
createRoot(document.getElementById('root')).render(isPublicEmployeeRoute?<PublicEmployeeProfile/>:<App/>);

 
