/******************************
 * Config & Storage Utilities *
 ******************************/
const STORE_24H = 'cms_24hStore';
const STORE_CSDD = 'cms_CSDD';
let selectedCMS = null; // '24hStore' | 'CSDD'
let currentTab = '24hStore'; // dùng ở manage.html
let editIndex = null; // đang sửa dòng nào

function getStoreKey(cms){
  return cms === 'CSDD' ? STORE_CSDD : STORE_24H;
}
function readStore(cms){
  const key = getStoreKey(cms);
  try{
    return JSON.parse(localStorage.getItem(key) || '[]');
  }catch(e){
    return [];
  }
}
function writeStore(cms, arr){
  localStorage.setItem(getStoreKey(cms), JSON.stringify(arr));
}
function splitLines(value){
  return value.split('\n').map(s => s.trim()).filter(Boolean);
}

/********************
 * Regex Converters *
 ********************/
const END = '(?=[./?#]|$)'; // lookahead

function convert_24hstore(url){
  let m;
  if ((m = url.match(new RegExp(`-p(\\d+)${END}`)))) {
    return `https://24hstore.vn/24hStore_adm25/index.php?module=products&view=products&task=edit&id=${m[1]}&page=1`;
  }
  if ((m = url.match(new RegExp(`-n(\\d+)${END}`)))) {
    return `https://24hstore.vn/24hStore_adm25/index.php?module=news&view=news&task=edit&id=${m[1]}&page=1`;
  }
  if ((m = url.match(new RegExp(`-sc(\\d+)${END}`)))) {
    return `https://24hstore.vn/24hStore_adm25/index.php?module=service&view=categories&task=edit&id=${m[1]}&page=1`;
  }
  if ((m = url.match(new RegExp(`-ds(\\d+)${END}`)))) {
    return `https://24hstore.vn/24hStore_adm25/index.php?module=service&view=service&task=edit&id=${m[1]}&page=1`;
  }
  return null;
}

function convert_csdd(url){
  let m;
  if ((m = url.match(new RegExp(`-sc(\\d+)${END}`)))) {
    return `https://chamsocdidong.com/admin/index.php?module=service&view=categories&task=edit&id=${m[1]}&type=&page=1`;
  }
  if ((m = url.match(new RegExp(`-ds(\\d+)${END}`)))) {
    return `https://chamsocdidong.com/admin/index.php?module=service&view=service&task=edit&id=${m[1]}&type=&page=1`;
  }
  if ((m = url.match(new RegExp(`-dp(\\d+)${END}`)))) {
    return `https://chamsocdidong.com/admin/index.php?module=products&view=products&task=edit&id=${m[1]}&type=&page=1`;
  }
  if ((m = url.match(new RegExp(`-ac(\\d+)${END}`)))) {
    return `https://chamsocdidong.com/admin/index.php?module=autumn&view=categories&task=edit&id=${m[1]}&type=&page=1`;
  }
  if ((m = url.match(new RegExp(`-c(\\d+)${END}`)))) {
    return `https://chamsocdidong.com/admin/index.php?module=contents&view=contents&task=edit&id=${m[1]}&type=&page=1`;
  }
  if ((m = url.match(new RegExp(`-n(\\d+)${END}`)))) {
    return `https://chamsocdidong.com/admin/index.php?module=news&view=news&task=edit&id=${m[1]}&type=&page=1`;
  }
  return null;
}

function convertByCMS(cms, url){
  return cms === 'CSDD' ? convert_csdd(url) : convert_24hstore(url);
}

/************************
 * Sidebar (both pages) *
 ************************/
function selectCMS(cms, elem){
  selectedCMS = cms;
  document.querySelectorAll('.cms-box').forEach(b => b.classList.remove('selected'));
  elem.classList.add('selected');
  if (document.getElementById('resultBody')) {
    document.getElementById('error').innerText = '';
    clearResults();
  }
}

/***********************
 * index.html Handlers *
 ***********************/
function clearResults(){
  const body = document.getElementById('resultBody');
  if (!body) return;
  body.innerHTML = '';
  document.getElementById('resultTable').style.display = 'none';
}

function convertFromInputs(){
  const err = document.getElementById('error');
  err.innerText = '';
  if (!selectedCMS){
    err.innerText = 'Vui lòng chọn CMS (24hStore / CSDD) ở sidebar.';
    return;
  }

  const urlLines = splitLines(document.getElementById('inputUrls').value.trim());
  if (!urlLines.length){
    err.innerText = 'Vui lòng nhập ít nhất 1 URL.';
    return;
  }

  const managerList = readStore(selectedCMS);
  const managerMap = new Map(managerList.map(x => [x.url.trim(), x.cms.trim()]));

  clearResults();
  const tbody = document.getElementById('resultBody');

  urlLines.forEach(u => {
    let converted = convertByCMS(selectedCMS, u);

    // Nếu không có cấu trúc → tra trong Manager
    if (!converted) {
      const manualCms = managerMap.get(u.trim());
      if (manualCms) {
        if (manualCms.startsWith("http")) {
          converted = manualCms;
        } else {
          converted = `<i>${manualCms}</i>`;
        }
      }
    }

    const cell = converted
      ? (converted.startsWith("http")
          ? `<a href="${converted}" target="_blank">${converted}</a>`
          : converted)
      : `<i>Không xác định</i>`;

    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${u}</td><td>${cell}</td>`;
    tbody.appendChild(tr);
  });

  document.getElementById('resultTable').style.display = 'table';
}

function copyConverted(){
  const table = document.getElementById('resultTable');
  if (!table || table.style.display === 'none'){
    alert('Chưa có dữ liệu để copy!');
    return;
  }
  const tds = Array.from(document.querySelectorAll('#resultBody td:nth-child(2)'));
  const lines = tds.map(td => td.innerText.trim()).filter(Boolean);
  if (!lines.length){
    alert('Không có URL CMS hợp lệ để copy!');
    return;
  }
  navigator.clipboard.writeText(lines.join('\n'))
    .then(()=> alert('Đã copy kết quả.'))
    .catch(()=> alert('Không thể copy!'));
}

/************************
 * Manager v2 (manage.html)
 ************************/
function switchTab(cms, elem){
  currentTab = cms;
  document.querySelectorAll('#sidebar .cms-box').forEach(b => b.classList.remove('selected'));
  if (elem) elem.classList.add('selected');
  renderManagerTable();
}

function refreshCurrentTab(){
  renderManagerTable();
}

function clearAllInTab(){
  if (!confirm(`Bạn chắc muốn xoá sạch dữ liệu của ${currentTab}?`)) return;
  writeStore(currentTab, []);
  renderManagerTable();
}

function normalizeUrl(url){
  if (!url) return '';
  return url.trim().replace(/\/+$/, '').toLowerCase();
}

// =========== Thêm & chống trùng ===========
function addUrlsToCurrentTab(){
  const areaUrls = document.getElementById('bulkUrls');
  const areaCms = document.getElementById('bulkCms');
  const urls = splitLines((areaUrls.value || '').trim());
  const cmsList = splitLines((areaCms.value || '').trim());
  if (!urls.length){
    alert('Vui lòng nhập ít nhất 1 URL.');
    return;
  }

  const now = new Date().toLocaleString();
  const arr = readStore(currentTab);
  let updated = 0, added = 0;

  urls.forEach((u, i) => {
    const norm = normalizeUrl(u);
    const existIndex = arr.findIndex(x => normalizeUrl(x.url) === norm);

    if (existIndex !== -1) {
      arr[existIndex].cms = cmsList[i] || arr[existIndex].cms;
      arr[existIndex].date = now;
      updated++;
    } else {
      arr.push({ url: u.trim(), cms: cmsList[i] || '', date: now });
      added++;
    }
  });

  writeStore(currentTab, arr);
  areaUrls.value = '';
  areaCms.value = '';
  renderManagerTable();

  if (added && updated)
    alert(`Đã thêm ${added} URL mới và cập nhật ${updated} URL trùng.`);
  else if (added)
    alert(`Đã thêm ${added} URL mới.`);
  else if (updated)
    alert(`Đã cập nhật ${updated} URL trùng.`);
  else
    alert('Không có thay đổi nào.');
}

// =========== Sửa inline ===========
function editOne(index){
  const rows = readStore(currentTab);
  const item = rows[index];
  if (!item) return;

  document.getElementById('bulkUrls').value = item.url;
  document.getElementById('bulkCms').value = item.cms || '';

  editIndex = index;

  const addBtn = document.querySelector('button[onclick="addUrlsToCurrentTab()"]');
  if (addBtn){
    addBtn.textContent = '💾 Lưu chỉnh sửa';
    addBtn.onclick = saveEdit;
  }
}

function saveEdit(){
  if (editIndex === null) return;
  const areaUrls = document.getElementById('bulkUrls');
  const areaCms = document.getElementById('bulkCms');
  const newUrl = areaUrls.value.trim();
  const newCms = areaCms.value.trim();

  if (!newUrl){
    alert('Vui lòng nhập URL.');
    return;
  }

  const arr = readStore(currentTab);
  arr[editIndex].url = newUrl;
  arr[editIndex].cms = newCms;
  arr[editIndex].date = new Date().toLocaleString();
  writeStore(currentTab, arr);

  editIndex = null;
  areaUrls.value = '';
  areaCms.value = '';
  renderManagerTable();

  const addBtn = document.querySelector('button[onclick="saveEdit()"]');
  if (addBtn){
    addBtn.textContent = 'Thêm vào tab hiện tại';
    addBtn.onclick = addUrlsToCurrentTab;
  }

  alert('Đã lưu chỉnh sửa thành công.');
}

function cancelEdit(){
  editIndex = null;
  document.getElementById('bulkUrls').value = '';
  document.getElementById('bulkCms').value = '';

  const addBtn = document.querySelector('button[onclick="saveEdit()"]');
  if (addBtn){
    addBtn.textContent = 'Thêm vào tab hiện tại';
    addBtn.onclick = addUrlsToCurrentTab;
  }
}

// =========== Render Table ===========
function renderManagerTable(){
  const info = document.getElementById('managerInfo');
  if (info){
    const arr = readStore(currentTab);
    info.innerHTML = `Đang xem: <code class="k">${currentTab}</code> — <span class="small">${arr.length} mục</span>`;
  }

  const tbody = document.getElementById('managerBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const rows = readStore(currentTab);
  rows.forEach((r, idx) => {
    const converted = convertByCMS(currentTab, r.url);
    const link = converted ? `<a href="${converted}" target="_blank">${converted}</a>` : `<i>Không xác định</i>`;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="nowrap">${idx+1}</td>
      <td>${r.url}</td>
      <td>${r.cms || '<span class="small">—</span>'}</td>
      <td class="nowrap small">${r.date || ''}</td>
      <td>${link}</td>
      <td class="nowrap">
        <button onclick="editOne(${idx})">✏️ Sửa</button>
        <button class="danger" onclick="deleteOne(${idx})">🗑 Xoá</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

// =========== Delete & Copy ===========
function deleteOne(index){
  const arr = readStore(currentTab);
  arr.splice(index, 1);
  writeStore(currentTab, arr);
  renderManagerTable();
}

function copyOne(encodedUrl){
  const u = decodeURIComponent(encodedUrl);
  if (!u){
    alert('Dòng này chưa có URL CMS hợp lệ để copy.');
    return;
  }
  navigator.clipboard.writeText(u)
    .then(()=> alert('Đã copy 1 URL CMS.'))
    .catch(()=> alert('Không thể copy!'));
}

function copyAllConverted(){
  const rows = readStore(currentTab);
  const list = rows.map(r => convertByCMS(currentTab, r.url)).filter(Boolean);
  if (!list.length){
    alert('Không có URL CMS hợp lệ trong tab này để copy.');
    return;
  }
  navigator.clipboard.writeText(list.join('\n'))
    .then(()=> alert(`Đã copy ${list.length} URL CMS của ${currentTab}.`))
    .catch(()=> alert('Không thể copy!'));
}

function exportData() {
  const data = {
    "24hStore": readStore('24hStore'),
    "CSDD": readStore('CSDD')
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'cms_data_backup.json';
  a.click();
}

function handleImportFile(input) {
  const file = input.files[0];
  if (!file) return;

  // Kiểm tra loại file
  if (!file.name.endsWith(".json")) {
    alert("❌ Vui lòng chọn file JSON hợp lệ (.json).");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);

      // Kiểm tra cấu trúc file hợp lệ
      if (typeof data !== "object" || (!data["24hStore"] && !data["CSDD"])) {
        alert("⚠️ File không đúng định dạng dữ liệu CMS.");
        return;
      }

      let imported24 = 0, importedCSDD = 0;

      if (Array.isArray(data["24hStore"])) {
        writeStore("24hStore", data["24hStore"]);
        imported24 = data["24hStore"].length;
      }

      if (Array.isArray(data["CSDD"])) {
        writeStore("CSDD", data["CSDD"]);
        importedCSDD = data["CSDD"].length;
      }

      // Thông báo kết quả
      alert(`✅ Đã nhập dữ liệu thành công!\n24hStore: ${imported24} mục\nCSDD: ${importedCSDD} mục`);

      // Làm mới bảng nếu đang ở trang manage.html
      if (typeof renderManagerTable === "function") {
        renderManagerTable();
      }

      // Reset input để có thể chọn lại file cũ nếu cần
      input.value = "";

    } catch (err) {
      console.error(err);
      alert("❌ File không hợp lệ hoặc bị lỗi khi đọc JSON!");
    }
  };

  reader.onerror = () => {
    alert("❌ Lỗi khi đọc file!");
  };

  reader.readAsText(file);
}

function triggerImport() {
  const input = document.getElementById("importJson");
  if (input) {
    input.click(); // ✅ Mở hộp thoại chọn file
  } else {
    alert("Không tìm thấy input file để nhập dữ liệu!");
  }
}
