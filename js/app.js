const STORAGE_KEY = 'orderQueue.v16.orders';
const SETTINGS_KEY = 'orderQueue.v16.settings';

// 👇 මෙතනට ඔයාගේ Google Apps Script Web App URL එක දාන්න (Deploy කරපු එකේ ලින්ක් එක)
const GOOGLE_SHEET_URL = "https://script.google.com/macros/s/AKfycbwU0b6kk5EsjJT9nhEedayvEAdG718XnwoKMoUBeEpVfpb7EKlG-Bpf78v2Ntfm9TlQ/exec"; 
const GOOGLE_SHEET_URl = ".."; 


const ORDER_STATUSES = ['Pending','Confirmed','Shipped','Delivered','Cancelled'];
const DELIVERY_STATUSES = ['Pending','Dispatched','In Transit','Delivered','Failed'];

let currentView = 'queue';
let myChart = null;

const $ = (id) => document.getElementById(id);
const loadOrders = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
};
const saveOrders = (o) => localStorage.setItem(STORAGE_KEY, JSON.stringify(o));

const defaultSettings = {
  businessName: 'Queue Manage',
  items: ['T-Shirt', 'Frock', 'Jeans', 'Skirt'],
  colors: ['Black', 'White', 'Blue', 'Red']
};
const loadSettings = () => {
  try { 
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    return s ? s : defaultSettings;
  } catch { return defaultSettings; }
};
const saveSettingsToStorage = (s) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));

function saveSettings() {
  const s = loadSettings();
  s.businessName = $('setBusinessName').value.trim() || 'Vogue Vibes';
  saveSettingsToStorage(s);
  $('brandNameDisplay').textContent = s.businessName;
  populateDropdowns();
}

function addSettingItem(type) {
  const input = type === 'items' ? $('newItemInput') : $('newColorInput');
  const val = input.value.trim();
  if (!val) return;
  const s = loadSettings();
  if (!s[type].includes(val)) {
    s[type].push(val);
    saveSettingsToStorage(s);
    renderSettings();
    populateDropdowns();
  }
  input.value = '';
}

function deleteSettingItem(type, index) {
  const s = loadSettings();
  s[type].splice(index, 1);
  saveSettingsToStorage(s);
  renderSettings();
  populateDropdowns();
}

function renderSettings() {
  const s = loadSettings();
  
  // Items List
  $('itemsList').innerHTML = `<div class="settings-list">` + s.items.map((item, i) => `
    <div class="setting-row">
      <span>${item}</span>
      <button class="btn-delete-item" onclick="deleteSettingItem('items', ${i})" title="Remove">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
      </button>
    </div>
  `).join('') + `</div>`;

  if(s.items.length === 0) {
    $('itemsList').innerHTML = '<div style="color:var(--text-mute); font-size:13px; padding:10px;">No items added yet.</div>';
  }

  // Colors List
  $('colorsList').innerHTML = `<div class="settings-list">` + s.colors.map((color, i) => `
    <div class="setting-row">
      <span>${color}</span>
      <button class="btn-delete-item" onclick="deleteSettingItem('colors', ${i})" title="Remove">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
      </button>
    </div>
  `).join('') + `</div>`;

  if(s.colors.length === 0) {
    $('colorsList').innerHTML = '<div style="color:var(--text-mute); font-size:13px; padding:10px;">No colors added yet.</div>';
  }
}

function populateDropdowns() {
  const s = loadSettings();
  $('item').innerHTML = '<option value="">Select Item...</option>' + s.items.map(i => `<option>${i}</option>`).join('');
  $('color').innerHTML = '<option value="">Select Color...</option>' + s.colors.map(c => `<option>${c}</option>`).join('');
  $('brandNameDisplay').textContent = s.businessName;
  $('setBusinessName').value = s.businessName;
}

const nextId = (orders) => orders.length ? Math.max(...orders.map(o => o.id)) + 1 : 1;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[c]));

// 👇 Google Sheets එකට ඩේටා යවන ෆන්ක්ෂන් එක
function syncToGoogleSheet(order) {
  if (GOOGLE_SHEET_URL === "YOUR_WEB_APP_URL_HERE") {
    console.warn("Google Sheet URL not set. Sync skipped.");
    return; 
  }

  const payload = {
    id: 'ORD-' + String(order.id).padStart(4, '0'),
    date: new Date(order.created).toLocaleString(),
    custName: order.custName,
    custPhone: order.custPhone,
    custAddress: order.custAddress,
    item: order.item,
    size: order.size,
    color: order.color,
    qty: order.qty,
    price: order.price,
    payment: order.payment,
    deliveryOption: order.deliveryOption,
    tracking: order.tracking,
    orderStatus: order.orderStatus,
    deliveryStatus: order.deliveryStatus,
    notes: order.notes
  };

  fetch(GOOGLE_SHEET_URL, {
    method: 'POST',
    mode: 'no-cors', // CORS ප්‍රශ්නයක් එන එක නවත්තන්න මේක අත්‍යවශ්‍යයි
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  .then(() => console.log('Successfully sent to Google Sheet:', payload.id))
  .catch(error => console.error('Google Sheet Sync Error:', error));
}

function openModal() {
  $('modalBg').classList.add('show');
  setTimeout(() => $('custName').focus(), 50);
}
function closeModal() {
  $('modalBg').classList.remove('show');
}
$('modalBg').addEventListener('click', (e) => {
  if (e.target.id === 'modalBg') closeModal();
});

// VIEW SWITCH
document.querySelectorAll('.nav-item').forEach(el => {
  el.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    el.classList.add('active');
    currentView = el.dataset.view;
    
    const titles = {
      queue: ['Order Queue','Pending orders first — manage & update'],
      all: ['All Orders','Complete order list'],
      delivered: ['Delivered','Completed deliveries'],
      settings: ['Settings','Manage your business items and colors']
    };

    $('viewTitle').textContent = titles[currentView][0];
    $('viewSub').textContent = titles[currentView][1];

    if (currentView === 'settings') {
      $('dashboardView').style.display = 'none';
      $('settingsView').style.display = 'block';
      $('newOrderBtn').style.display = 'none';
      renderSettings();
    } else {
      $('dashboardView').style.display = 'block';
      $('settingsView').style.display = 'none';
      $('newOrderBtn').style.display = 'inline-flex';
      $('listTitle').textContent = titles[currentView][0];
      
      if (currentView === 'queue') {
        $('queueOnlyView').style.display = 'block';
      } else {
        $('queueOnlyView').style.display = 'none';
      }
      
      render();
    }
  });
});

// LIGHT THEME CHART
function renderChart(stats) {
  const canvas = document.getElementById('statusChart');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (myChart) { myChart.destroy(); }

  const totalOrders = (stats.Pending||0) + (stats.Confirmed||0) + (stats.Shipped||0) + (stats.Delivered||0) + (stats.Cancelled||0);
  
  const totalTextEl = document.getElementById('chartTotalText');
  if(totalTextEl) totalTextEl.innerText = totalOrders;

  const chartData = totalOrders === 0 ? [1] : [
    stats.Pending || 0, stats.Confirmed || 0, stats.Shipped || 0, stats.Delivered || 0, stats.Cancelled || 0
  ];

  const chartColors = totalOrders === 0 ? ['#e5e9f0'] : [
    '#fbbf24', '#60a5fa', '#a78bfa', '#34d399', '#f87171'
  ];

  const chartLabels = totalOrders === 0 ? ['No Orders Yet'] : ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

  const gradientColors = chartColors.map(color => {
    if (totalOrders === 0) return color;
    const gradient = ctx.createLinearGradient(0, 0, 0, 260);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color + 'aa'); 
    return gradient;
  });

  myChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: chartLabels,
      datasets: [{
        data: chartData,
        backgroundColor: gradientColors,
        borderWidth: 2,
        borderColor: '#ffffff',
        hoverOffset: 6,
        hoverBorderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '75%',
      animation: {
        animateScale: true,
        animateRotate: true,
        duration: 1000,
        easing: 'easeOutQuart'
      },
      plugins: {
        legend: {
          position: window.innerWidth < 768 ? 'bottom' : 'right',
          labels: {
            usePointStyle: true,
            pointStyle: 'circle',
            padding: window.innerWidth < 768 ? 10 : 20,
            color: '#5b6579',
            font: { family: "'Inter', sans-serif", size: window.innerWidth < 768 ? 10 : 12, weight: '600' }
          }
        },
        tooltip: {
          enabled: totalOrders > 0,
          backgroundColor: '#ffffff',
          titleColor: '#1a1f2e',
          bodyColor: '#5b6579',
          borderColor: '#e5e9f0',
          borderWidth: 1,
          padding: 12,
          boxPadding: 6,
          usePointStyle: true,
          callbacks: {
            label: function(context) {
              return ` ${context.label}: ${context.raw} orders`;
            }
          }
        }
      }
    }
  });
}

// RENDER
function render() {
  const orders = loadOrders();

  const pendingCount = orders.filter(o => o.orderStatus === 'Pending').length;
  $('navPending').textContent = pendingCount;

  const stats = {};
  orders.forEach(o => { stats[o.orderStatus] = (stats[o.orderStatus] || 0) + 1; });
  const totalRevenue = orders
    .filter(o => o.orderStatus !== 'Cancelled')
    .reduce((s, o) => s + (Number(o.price)||0) * (Number(o.qty)||1), 0);

  $('kpis').innerHTML = `
    <div class="kpi warn">
      <div class="kpi-label">Pending Orders</div>
      <div class="kpi-value warn">${stats.Pending || 0}</div>
      <div class="kpi-foot">Awaiting action</div>
    </div>
    <div class="kpi info">
      <div class="kpi-label">In Progress</div>
      <div class="kpi-value info">${(stats.Confirmed||0) + (stats.Shipped||0)}</div>
      <div class="kpi-foot">Confirmed + Shipped</div>
    </div>
    <div class="kpi ok">
      <div class="kpi-label">Delivered</div>
      <div class="kpi-value ok">${stats.Delivered || 0}</div>
      <div class="kpi-foot">Completed</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Total Revenue</div>
      <div class="kpi-value">LKR ${totalRevenue.toLocaleString()}</div>
      <div class="kpi-foot">${orders.length} total orders</div>
    </div>
  `;

  if (currentView === 'queue') {
    renderChart(stats);
  }

  let filtered = orders.slice();
  if (currentView === 'queue') {
    filtered = filtered.filter(o => !['Delivered','Cancelled'].includes(o.orderStatus));
  } else if (currentView === 'delivered') {
    filtered = filtered.filter(o => o.orderStatus === 'Delivered');
  }

  const search = $('searchBox').value.toLowerCase().trim();
  const fStatus = $('filterStatus').value;
  const fDelivery = $('filterDelivery').value;

  filtered = filtered.filter(o => {
    if (fStatus && o.orderStatus !== fStatus) return false;
    if (fDelivery && o.deliveryOption !== fDelivery) return false;
    if (search) {
      const hay = [o.custName, o.custPhone, o.custAddress, o.item, o.tracking,
                   'ORD-' + String(o.id).padStart(4,'0')].join(' ').toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const pr = { Pending:0, Confirmed:1, Shipped:2, Delivered:3, Cancelled:4 };
  filtered.sort((a,b) => {
    const pa = pr[a.orderStatus] ?? 9, pb = pr[b.orderStatus] ?? 9;
    if (pa !== pb) return pa - pb;
    return a.created - b.created;
  });

  const list = $('queueList');
  if (!filtered.length) {
    list.innerHTML = `
      <div class="empty">
        <div class="icon">🗂️</div>
        <div class="msg">No orders yet. Click "＋ New Order" to add one.</div>
      </div>`;
    return;
  }

  list.innerHTML = filtered.map(o => {
    const idStr = 'ORD-' + String(o.id).padStart(4,'0');
    const ds = o.deliveryStatus || 'Pending';
    const dsClass = 'ds-' + ds.replace(/\s+/g,'');
    return `
    <div class="order-card s-${o.orderStatus}">
      <div class="oc-head">
        <div class="oc-left">
          <div class="oc-id">${idStr}</div>
          <div class="oc-name">${esc(o.custName)}</div>
          <div class="oc-date">${new Date(o.created).toLocaleString()}</div>
        </div>
        <div class="oc-badges">
          <span class="pill st-${o.orderStatus}"><span class="dot"></span>${o.orderStatus}</span>
          <span class="pill ${dsClass}">🚚 ${ds}</span>
        </div>
      </div>

      <div class="oc-body">
        <div class="line"><span class="k">Phone</span><span class="v">${esc(o.custPhone)}</span></div>
        <div class="line"><span class="k">Address</span><span class="v">${esc(o.custAddress)}</span></div>
        <div class="line"><span class="k">Item</span><span class="v">${esc(o.item)}${o.size?' · '+esc(o.size):''}${o.color?' · '+esc(o.color):''}</span></div>
        <div class="line"><span class="k">Qty / Price</span><span class="v price">${o.qty} × LKR ${Number(o.price||0).toLocaleString()}</span></div>
        <div class="line"><span class="k">Courier</span><span class="v">${o.deliveryOption ? esc(o.deliveryOption) : '—'}</span></div>
        <div class="line"><span class="k">Tracking</span><span class="v">${o.tracking ? '<span class="track">'+esc(o.tracking)+'</span>' : '<span style="color:var(--text-mute)">not set</span>'}</span></div>
        ${o.notes ? `<div class="line" style="grid-column:1/-1"><span class="k">Notes</span><span class="v">${esc(o.notes)}</span></div>` : ''}
      </div>

      <div class="oc-controls">
        <div class="field">
          <label>Order Status</label>
          <select onchange="updateOrder('${o.id}','orderStatus',this.value)">
            ${ORDER_STATUSES.map(s=>`<option ${s===o.orderStatus?'selected':''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Delivery Status</label>
          <select onchange="updateOrder('${o.id}','deliveryStatus',this.value)">
            ${DELIVERY_STATUSES.map(s=>`<option ${s===ds?'selected':''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Tracking # <span class="opt">(optional)</span></label>
          <input type="text" value="${esc(o.tracking||'')}"
            placeholder="Add tracking…"
            onchange="updateOrder('${o.id}','tracking',this.value)">
        </div>
        <button class="btn-icon" title="Delete order" onclick="deleteOrder('${o.id}')">🗑</button>
      </div>
    </div>`;
  }).join('');
}

// FORM SUBMIT
$('orderForm').addEventListener('submit', e => {
  e.preventDefault();
  const orders = loadOrders();
  
  // අලුත් Order එක වෙන වෙනම හදාගන්නවා
  const newOrder = {
    id: nextId(orders),
    custName: $('custName').value.trim(),
    custPhone: $('custPhone').value.trim(),
    custAddress: $('custAddress').value.trim(),
    item: $('item').value,
    size: $('size').value,
    color: $('color').value,
    qty: Number($('qty').value) || 1,
    price: Number($('price').value) || 0,
    payment: $('payment').value,
    deliveryOption: $('deliveryOption').value,
    tracking: $('tracking').value.trim(),
    orderStatus: $('orderStatus').value,
    deliveryStatus: 'Pending',
    notes: $('notes').value.trim(),
    created: Date.now()
  };
  
  orders.push(newOrder);
  saveOrders(orders);
  
  // 👇 මෙතනදී තමයි Google Sheet එකට යවන්නේ
  syncToGoogleSheet(newOrder); 
  
  e.target.reset();
  $('qty').value = 1;
  closeModal();
  render();
});

function updateOrder(id, field, value) {
  const orders = loadOrders();
  const o = orders.find(x => x.id == id);
  if (!o) return;
  o[field] = value;
  if (field === 'orderStatus') {
    if (value === 'Delivered') o.deliveryStatus = 'Delivered';
    else if (value === 'Shipped' && o.deliveryStatus === 'Pending') o.deliveryStatus = 'Dispatched';
  }
  saveOrders(orders);
  render();
}
function deleteOrder(id) {
  if (!confirm('Delete this order?')) return;
  saveOrders(loadOrders().filter(o => o.id != id));
  render();
}

$('searchBox').addEventListener('input', render);
$('filterStatus').addEventListener('change', render);
$('filterDelivery').addEventListener('change', render);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

document.addEventListener('DOMContentLoaded', () => {
  populateDropdowns();
  render();
});