let curTab = 'log', curU = '';
const $ = id => document.getElementById(id);
const api = async (e, d) => (await fetch('/api/'+e, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(d) })).json();

const formatRupee = (num) => Number(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function showToast(msg, type = 'success') {
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `<i class="${type === 'success' ? 'ri-checkbox-circle-fill' : 'ri-error-warning-fill'}"></i> ${msg}`;
    $('toast-container').appendChild(t);
    setTimeout(() => {
        t.style.animation = 'slideIn 0.3s reverse forwards';
        setTimeout(() => t.remove(), 300);
    }, 3000);
}

function setTab(t) {
    curTab = t;
    $('tab-log').className = t=='log' ? 'tab-btn active' : 'tab-btn';
    $('tab-reg').className = t=='reg' ? 'tab-btn active' : 'tab-btn';
    $('nm-group').style.display = t=='reg' ? 'block' : 'none';
    $('auth-btn').querySelector('.btn-content').innerHTML = (t=='log' ? 'Access Vault' : 'Create Account') + ' <i class="ri-arrow-right-line"></i>';
}

async function auth() {
    let u=$('u').value, p=$('p').value, nm=$('nm').value;
    if(!u || !p || (curTab=='reg' && !nm)) return showToast('Please fill all fields', 'error');
    
    const btnContent = $('auth-btn').querySelector('.btn-content');
    btnContent.innerHTML = '<i class="ri-loader-4-line" style="animation: spin 1s linear infinite;"></i> Processing...';
    
    let res = await api(curTab, {u,p,nm});
    btnContent.innerHTML = (curTab=='log' ? 'Access Vault' : 'Create Account') + ' <i class="ri-arrow-right-line"></i>';

    if(res.s) {
        if(curTab=='reg') { 
            setTab('log'); 
            showToast('Account Created! Please login.', 'success'); 
        } else { 
            curU = u; 
            $('auth-wrapper').classList.remove('active'); 
            $('dash-wrapper').classList.add('active'); 
            loadDash(); 
            showToast('Login Successful', 'success');
        }
    } else {
        showToast(res.m || 'Authentication failed', 'error');
    }
}

// Animate numbers
function animateValue(obj, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = formatRupee(progress * (end - start) + start);
        if (progress < 1) { window.requestAnimationFrame(step); }
    };
    window.requestAnimationFrame(step);
}

async function loadDash() {
    let r = await api('log', {u:curU, p:$('p').value});
    if(r.s) { 
        let cleanName = r.nm.replace(/_/g, ' ');
        $('user-nm').innerText = cleanName; 
        $('side-nm').innerText = cleanName;
        // Animate balance
        let balEl = $('user-bal');
        let currentBal = parseFloat(balEl.innerText.replace(/,/g, '')) || 0;
        animateValue(balEl, currentBal, r.b, 800);
    }
    
    let h = await api('his', {u:curU});
    if(h.s && h.tx) {
        let totalIn = 0, totalOut = 0;
        
        $('tx-list').innerHTML = h.tx.map(t => {
            let p = t.split(':');
            let cls = p[0].split('_')[0].toLowerCase(); 
            let amount = parseFloat(p[1]);
            let typeLabel = cls;
            let details = "Account Action";
            let amtClass = "pos";
            let displayType = cls;
            let icon = 'ri-swap-line';

            if (cls === 'deposit') { details = 'Added funds to vault'; totalIn += amount; icon = 'ri-download-2-line'; }
            else if (cls === 'withdraw') { details = 'Cash out / ATM'; amtClass = 'neg'; totalOut += amount; icon = 'ri-upload-2-line'; }
            else if (cls === 'transferto') { displayType = 'transfer'; details = `Sent to @${p[0].split('_')[1]}`; amtClass = 'neg'; totalOut += amount; icon = 'ri-arrow-right-up-line'; }
            else if (cls === 'transferfrom') { displayType = 'transfer'; details = `Received from @${p[0].split('_')[1]}`; totalIn += amount; icon = 'ri-arrow-left-down-line'; }

            return `
                <tr>
                    <td><span class="tx-type ${displayType}"><i class="${icon}"></i> ${displayType}</span></td>
                    <td>${details}</td>
                    <td class="tx-amount ${amtClass}">${amtClass === 'neg' ? '-' : '+'}₹${formatRupee(amount)}</td>
                    <td><i class="ri-shield-check-fill" style="color: var(--success); font-size: 20px;"></i></td>
                </tr>
            `;
        }).join('');
        
        animateValue($('stat-in').innerText !== '₹0.00' ? $('stat-in') : { innerHTML: '' }, 0, totalIn, 800);
        animateValue($('stat-out').innerText !== '₹0.00' ? $('stat-out') : { innerHTML: '' }, 0, totalOut, 800);
        $('stat-in').innerHTML = `₹${formatRupee(totalIn)}`;
        $('stat-out').innerHTML = `₹${formatRupee(totalOut)}`;
    }
}

function toggleModal(id) {
    let m = $(id);
    let o = $('modal-overlay');
    if(m.classList.contains('active')) {
        m.classList.remove('active');
        o.classList.remove('active');
    } else {
        document.querySelectorAll('.modal').forEach(x => x.classList.remove('active'));
        m.classList.add('active');
        o.classList.add('active');
    }
}

async function doTx(e, d, modalId) {
    let r = await api(e, {u:curU, ...d});
    if(r.s) {
        toggleModal(modalId);
        loadDash();
        showToast('Transaction Successful', 'success');
        ['dep-a','wit-a','tra-to','tra-a','upd-nm','upd-p'].forEach(id => { if($(id)) $(id).value=''; });
    }
    else showToast('Transaction Failed. Check limits.', 'error');
}

const deposit = () => doTx('dep', {a:$('dep-a').value}, 'dep-modal');
const withdraw = () => doTx('wit', {a:$('wit-a').value}, 'wit-modal');
const transfer = () => doTx('tra', {to:$('tra-to').value, a:$('tra-a').value}, 'tra-modal');

function showSection(sec) {
    if(sec === 'settings-sec') { toggleModal('upd-modal'); }
    else if (sec === 'transfer-sec') { toggleModal('tra-modal'); }
    else { showToast('Feature locked in current tier', 'error'); }
}

const updateProfile = () => {
    let p = $('upd-p').value, nm = $('upd-nm').value;
    if(!p || !nm) return showToast("Fill new name and password", 'error');
    doTx('upd', {p, nm}, 'upd-modal').then(()=>{ $('p').value=p; loadDash(); });
};

function logout() {
    curU=''; $('u').value=''; $('p').value=''; $('nm').value=''; 
    $('dash-wrapper').classList.remove('active'); 
    $('auth-wrapper').classList.add('active'); 
    document.querySelectorAll('.modal').forEach(x => x.classList.remove('active'));
    $('modal-overlay').classList.remove('active');
    showToast('Securely logged out', 'success');
}

$('modal-overlay').addEventListener('click', () => {
    document.querySelectorAll('.modal').forEach(x => x.classList.remove('active'));
    $('modal-overlay').classList.remove('active');
});

const style = document.createElement('style');
style.innerHTML = `@keyframes spin { 100% { transform: rotate(360deg); } }`;
document.head.appendChild(style);
