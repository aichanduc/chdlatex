// Optional Google Drive project backups. No credential or access token persistence.
// Identity: https://developers.google.com/identity/oauth2/web/guides/use-token-model
// Scope: https://developers.google.com/workspace/drive/api/guides/api-specific-auth
// Files and uploads: https://developers.google.com/workspace/drive/api/guides/manage-uploads
import {restore} from './project.mjs';

export const DRIVE_SCOPE='https://www.googleapis.com/auth/drive.file';
export const DRIVE_LIMIT=5*1024*1024;
const API='https://www.googleapis.com/drive/v3/files';
const UPLOAD='https://www.googleapis.com/upload/drive/v3/files';
const MIME='application/json';
const PREFIX='ChdTex Backup ';
const PROPERTY='chdtexProjectBackup';
const VERSION='1';
const FIELDS='id,name,mimeType,trashed,size,createdTime,appProperties,ownedByMe';
const QUERY="trashed = false and mimeType = 'application/json' and name contains 'ChdTex Backup ' and appProperties has { key='chdtexProjectBackup' and value='1' } and 'me' in owners";
const ID_RE=/^[a-zA-Z0-9_-]{1,160}$/u;
const NAME_RE=/^ChdTex Backup \d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z\.json$/u;
const enc=new TextEncoder();
export const isWebClientId=id=>typeof id==='string'&&/^\d+-[a-zA-Z0-9_-]{8,128}\.apps\.googleusercontent\.com$/u.test(id);

let loadingGIS;
function loadGIS(doc) {
  if(globalThis.google?.accounts?.oauth2?.initTokenClient)return Promise.resolve(globalThis.google.accounts.oauth2);
  return loadingGIS??=new Promise((resolve,reject)=>{
    const node=doc.createElement('script');
    node.src='https://accounts.google.com/gsi/client';node.async=true;
    const finish=(err,api)=>{
      clearTimeout(timer);
      node.onload=node.onerror=null;
      if(err){node.remove();reject(err);}
      else resolve(api);
    };
    const timer=setTimeout(()=>finish(Error('Không tải được kết nối Google.')),12000);
    node.onload=()=>{
      const api=globalThis.google?.accounts?.oauth2;
      if(!api?.initTokenClient)finish(Error('Thư viện kết nối Google không khả dụng.'));
      else finish(null,api);
    };
    node.onerror=()=>finish(Error('Không tải được kết nối Google.'));
    doc.head.append(node);
  }).catch(e=>{loadingGIS=null;throw e;});
}
function expectedFile(file) {
  return !!(file&&ID_RE.test(String(file.id??''))&&NAME_RE.test(String(file.name??''))&&
    file.mimeType===MIME&&file.trashed===false&&file.ownedByMe===true&&file.appProperties?.[PROPERTY]===VERSION&&
    /^\d+$/u.test(String(file.size??''))&&Number(file.size)>0&&Number(file.size)<=DRIVE_LIMIT);
}
const fileView=f=>({id:f.id,name:f.name,size:Number(f.size),createdTime:f.createdTime??''});
function validateBackup(raw) {
  if(typeof raw!=='string'||raw.length>DRIVE_LIMIT||enc.encode(raw).length>DRIVE_LIMIT)
    throw Error('Bản sao Drive phải là JSON và tối đa 5 MB. Anh vẫn có thể dùng bản sao JSON trên thiết bị.');
  try {restore(raw);} catch {throw Error('Bản sao Drive không đúng định dạng dự án ChdTex.');}
  return raw;
}
async function textLimited(response) {
  const advertised=response.headers?.get('content-length');
  if(advertised&&Number(advertised)>DRIVE_LIMIT)throw Error('Bản sao Drive vượt giới hạn 5 MB.');
  const reader=response.body?.getReader?.();
  if(!reader) return response.text();
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let bytes=0, text='';
  try{
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>DRIVE_LIMIT){await reader.cancel();throw Error('Bản sao Drive vượt giới hạn 5 MB.');}
      text+=decoder.decode(value,{stream:true});
    }
    return text+decoder.decode();
  } finally {reader.releaseLock();}
}
function friendlyOAuth(error) {
  if(error==='popup_failed_to_open')return 'Không mở được cửa sổ Google. Hãy cho phép cửa sổ bật lên rồi thử lại.';
  if(error==='popup_closed'||error==='access_denied')return 'Chưa cấp quyền Google Drive.';
  if(error==='invalid_client'||error==='unauthorized_client'||error==='origin_mismatch')
    return 'OAuth Client ID chưa được cấu hình cho địa chỉ web này.';
  if(error==='timeout')return 'Kết nối Google quá thời gian. Hãy đóng cửa sổ cấp quyền cũ rồi thử lại.';
  return 'Không thể kết nối Google Drive. Kiểm tra cấu hình ứng dụng hoặc thử lại.';
}
function dateName(now) {return PREFIX+new Date(now).toISOString().replaceAll(':','-').replace('.','-')+'.json';}
const params=values=>new URLSearchParams(values).toString();

export function createDriveClient({
  fetcher=(...a)=>globalThis.fetch(...a),clock=()=>Date.now(),newNonce=()=>globalThis.crypto.randomUUID(),authTimeout=120000
}={}) {
  let auth=null, pending=null, controller=null, known=new Map(),generation=0;
  function connected(){return !!auth&&auth.expiry>clock()+10000;}
  function clearSession(){
    generation++;
    auth=null;known.clear();
    controller?.abort();
    controller=null;
  }
  function disconnect(){
    pending?.cancel();
    clearSession();
  }
  function authorize(clientId,oauth) {
    if(!isWebClientId(clientId))return Promise.reject(Error('Cần OAuth Client ID loại Web application, không phải Client Secret.'));
    if(!oauth?.initTokenClient)return Promise.reject(Error('Chưa chuẩn bị kết nối Google.'));
    if(pending)return Promise.reject(Error('Đang chờ cửa sổ cấp quyền Google.'));
    clearSession();
    const epoch=generation;
    return new Promise((resolve,reject)=>{
      const finish=(error,response)=>{
        if(!pending||pending.epoch!==epoch||generation!==epoch)return;
        clearTimeout(pending.timer);pending=null;
        if(error){reject(Error(friendlyOAuth(error)));return;}
        const token=response?.access_token,
          scopes=String(response?.scope??'').trim().split(/\s+/u),
          expiry=Number(response?.expires_in);
        if(typeof token!=='string'||!/^[\x21-\x7e]{1,8192}$/u.test(token)||scopes.length!==1||scopes[0]!==DRIVE_SCOPE||
          !Number.isFinite(expiry)||expiry<=10){
          reject(Error('Google không cấp đúng quyền drive.file. Không có tệp nào được gửi.'));
          return;
        }
        auth={token,expiry:clock()+expiry*1000};controller=new AbortController();resolve(true);
      };
      const timer=setTimeout(()=>finish('timeout'),authTimeout);
      pending={epoch,timer,cancel:()=>finish('popup_closed')};
      try {
        const client=oauth.initTokenClient({
          client_id:clientId,scope:DRIVE_SCOPE,include_granted_scopes:false,
          callback:r=>finish(r?.error,r),error_callback:e=>finish(e?.type??'unknown')
        });
        // This happens synchronously within the explicit OAuth button event.
        client.requestAccessToken({prompt:'consent'});
      } catch {finish('unknown');}
    });
  }
  async function request(url,init={}) {
    if(!connected()){clearSession();throw Error('Phiên Google Drive đã hết hạn hoặc chưa kết nối.');}
    const epoch=generation, key=auth.token;
    let response;
    try {
      response=await fetcher(url,{
        ...init,headers:{...init.headers,Authorization:'Bearer '+key},
        signal:controller.signal,credentials:'omit',redirect:'error',cache:'no-store'
      });
    } catch {
      if(epoch!==generation)throw Error('Đã ngắt phiên Google Drive.');
      throw Error('Không thể gọi Google Drive. Kiểm tra mạng rồi thử lại.');
    }
    if(epoch!==generation)throw Error('Đã ngắt phiên Google Drive.');
    if(response.status===401){clearSession();throw Error('Phiên Google Drive đã hết hạn. Hãy kết nối lại.');}
    if(response.status===403)throw Error('Google Drive từ chối quyền. Kiểm tra cấu hình hoặc dung lượng Drive.');
    if(response.status===404)throw Error('Không tìm thấy bản sao trong Drive.');
    if(response.status===429)throw Error('Google Drive đang giới hạn yêu cầu. Hãy thử lại sau.');
    if(!response.ok)throw Error('Google Drive không hoàn thành yêu cầu.');
    return response;
  }
  async function json(...args){
    const epoch=generation;
    const response=await request(...args);
    let data;
    try {data=await response.json();} catch {throw Error('Google Drive trả về dữ liệu không hợp lệ.');}
    if(epoch!==generation)throw Error('Đã ngắt phiên Google Drive.');
    return data;
  }
  async function list() {
    const available=new Map();let nextPageToken='';let pages=0;
    do {
      const data=await json(API+'?'+params({q:QUERY,fields:'nextPageToken,files('+FIELDS+')',spaces:'drive',
        corpora:'user',orderBy:'createdTime desc',pageSize:'50',...(nextPageToken?{pageToken:nextPageToken}:{})}));
      if(!Array.isArray(data.files))throw Error('Google Drive không trả về danh sách bản sao.');
      for(const file of data.files)if(expectedFile(file))available.set(file.id,fileView(file));
      nextPageToken=typeof data.nextPageToken==='string'&&data.nextPageToken.length<4096?data.nextPageToken:'';
    } while (nextPageToken&&++pages<5);
    known=available;
    return {files:[...available.values()],more:!!nextPageToken};
  }
  async function upload(input){
    const raw=validateBackup(input), name=dateName(clock());
    const boundary='chdtex-'+String(newNonce()).replace(/[^a-zA-Z0-9_-]/gu,'');
    if(!/^chdtex-[a-zA-Z0-9_-]{8,80}$/u.test(boundary))throw Error('Không tạo được gói gửi Drive.');
    const info={name,mimeType:MIME,appProperties:{[PROPERTY]:VERSION}};
    const body=new Blob([
      '--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify(info),
      '\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n',raw,'\r\n--'+boundary+'--\r\n'
    ]);
    const file=await json(UPLOAD+'?'+params({uploadType:'multipart',fields:FIELDS}),{
      method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body});
    if(!expectedFile(file)||file.name!==name)throw Error('Chưa xác nhận được tên bản sao Google Drive.');
    const candidate=fileView(file);
    known.set(file.id,candidate);
    return candidate;
  }
  async function download(id){
    if(typeof id!=='string'||!ID_RE.test(id)||!known.has(id))
      throw Error('Chỉ có thể mở bản sao ChdTex đã được tìm thấy trong Drive.');
    const epoch=generation;
    const url=API+'/'+encodeURIComponent(id);
    const file=await json(url+'?'+params({fields:FIELDS}));
    if(!expectedFile(file)||file.id!==id)throw Error('Tệp này không còn là bản sao ChdTex hợp lệ.');
    const response=await request(url+'?alt=media');
    const body=await textLimited(response);
    if(epoch!==generation)throw Error('Đã ngắt phiên Google Drive.');
    return validateBackup(body);
  }
  return Object.freeze({authorize,connected,disconnect,list,upload,download});
}

function element(doc,tag,text,props={}) {
  const e=doc.createElement(tag);
  if(text!==undefined)e.textContent=text;
  for(const [k,v] of Object.entries(props)){if(k==='className')e.className=v;else e.setAttribute(k,v);}
  return e;
}
export function mountDrive(container,{getBackup,restoreBackup,clientId='',client=createDriveClient(),loadIdentity=loadGIS,
  confirmAction=message=>globalThis.confirm(message)}={}) {
  if(!container?.ownerDocument||typeof getBackup!=='function'||typeof restoreBackup!=='function')return null;
  const doc=container.ownerDocument;
  const e=(type,name,props)=>element(doc,type,name,props);
  const b=(text)=>e('button',text,{type:'button'});
  const card=e('article',undefined,{className:'panel pad'});
  const intro=e('p','Tùy chọn. ChdTex chỉ tạo và đọc bản sao do ứng dụng tạo trong Drive của anh. Không quét các tài liệu Drive khác.');
  const disclosure=e('p','Khi bấm lưu lên Drive, Google nhận toàn bộ dự án đang mở: tệp .tex, hình và tệp đính kèm trong dự án. Không gửi kho câu hỏi, thư viện mẫu hay gói riêng không gắn với dự án. Tệp JSON trên Drive không được ChdTex mã hóa.');
  const idLabel=e('label','OAuth Web Client ID của ChdTex (không nhập Client Secret)');
  const idInput=e('input',undefined,{type:'text',spellcheck:'false',autocomplete:'off',placeholder:'…apps.googleusercontent.com'});
  idInput.value=isWebClientId(clientId)?clientId:'';
  idLabel.append(idInput);
  if(isWebClientId(clientId))idLabel.hidden=true;
  const row=e('div',undefined,{className:'row'});
  const prepare=b('Chuẩn bị kết nối Google'), connect=b('Mở cửa sổ cấp quyền Google');
  const upload=b('Lưu dự án hiện tại lên Drive'), refresh=b('Tìm bản sao ChdTex');
  const leave=b('Ngắt trên trình duyệt này');
  const status=e('p','Drive chưa kết nối. Anh vẫn có thể tải/nạp bản sao JSON không cần đăng nhập.',{role:'status','aria-live':'polite'});
  const remote=e('ul',undefined,{'aria-label':'Bản sao ChdTex khả dụng'});
  const manage=e('a','Quản lý quyền của ứng dụng trong tài khoản Google',{href:'https://myaccount.google.com/connections',rel:'noopener noreferrer',target:'_blank'});
  const setup=e('details');
  setup.append(e('summary','Thiết lập nếu của mình chưa có Client ID'),
    e('p','Chủ site cần bật Google Drive API, khai báo ứng dụng OAuth và thêm đúng origin của site (không kèm đường dẫn) vào Authorized JavaScript origins. Nếu ứng dụng ở chế độ thử nghiệm, tài khoản phải nằm trong danh sách test user.'),
    e('a','Tài liệu thiết lập OAuth của Google',{href:'https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid',target:'_blank',rel:'noopener noreferrer'}));
  const op=[prepare,connect,upload,refresh,leave];
  row.append(...op);
  card.append(e('h2','Sao lưu Google Drive'),intro,disclosure,idLabel,row,status,remote,setup,manage);
  container.replaceChildren(card);
  let identity,busy=false;
  const statusText=text=>{status.textContent=text;};
  function sync(){
    prepare.hidden=!!identity;connect.hidden=!identity||client.connected();
    upload.hidden=refresh.hidden=leave.hidden=!client.connected();
    for(const control of op)control.disabled=busy;
    for(const control of remote.querySelectorAll('button'))control.disabled=busy;
    idInput.disabled=busy||client.connected();
  }
  async function interactive(fn) {
    if(busy)return;
    busy=true;sync();
    try {await fn();} catch(error){statusText(error?.message??'Không hoàn thành thao tác Drive.');}
    finally {
      if(!client.connected())remote.replaceChildren();
      busy=false;sync();
    }
  }
  function ready() {
    prepare.addEventListener('click',()=>interactive(async()=>{
      if(!isWebClientId(idInput.value.trim()))throw Error('Hãy nhập OAuth Web Client ID đã cấu hình cho trang ChdTex.');
      statusText('Đang tải thư viện định danh của Google. Chưa gửi dự án.');
      identity=await loadIdentity(doc);
      statusText('Đã tải thư viện. Bấm mở cửa sổ cấp quyền để tiếp tục.');
    }));
    connect.addEventListener('click',()=>interactive(async()=>{
      statusText('Đang chờ anh cấp quyền drive.file trong cửa sổ Google.');
      await client.authorize(idInput.value.trim(),identity);remote.replaceChildren();
      statusText('Đã kết nối. Chưa gửi dự án nào.');
    }));
    upload.addEventListener('click',()=>interactive(async()=>{
      if(!confirmAction('Gửi toàn bộ dự án đang mở và tệp đính kèm lên Google Drive của anh?'))return;
      statusText('Đang lưu bản sao riêng vào Drive…');
      const file=await client.upload(await getBackup());
      statusText('Đã lưu '+file.name+' vào Google Drive.');
    }));
    refresh.addEventListener('click',()=>interactive(async()=>{
      statusText('Đang tìm bản sao ChdTex đã tạo trong Drive…');
      const {files,more}=await client.list();
      remote.replaceChildren();
      for(const file of files){
        const li=e('li'),button=b('Nạp '+file.name);
        button.addEventListener('click',()=>interactive(async()=>{
          if(!confirmAction('Nạp “'+file.name+'” từ Drive và thay dự án đang mở? Hãy sao lưu trước nếu cần.'))return;
          statusText('Đang tải bản sao được chọn từ Drive…');
          const raw=await client.download(file.id);
          await restoreBackup(raw);
          statusText('Đã nạp '+file.name+'.');
        }));
        li.append(button);remote.append(li);
      }
      statusText(files.length?'Tìm thấy '+files.length+' bản sao'+(more?' gần nhất.':'.'):'Chưa tìm thấy bản sao ChdTex nào.');
    }));
    leave.addEventListener('click',()=>{client.disconnect();remote.replaceChildren();statusText('Đã bỏ token trên trình duyệt này. Có thể thu hồi quyền đã cấp trong tài khoản Google.');sync();});
    sync();
  }
  ready();
  return {disconnect:()=>{client.disconnect();remote.replaceChildren();sync();}};
}
