
const $ = s => document.querySelector(s);

let balance = 10000;
let phone = '';

const valid = p => /^1\d{9}$/.test(p);

function tab(t) {
  document.querySelectorAll('.tab').forEach(x =>
    x.classList.toggle('active', x.dataset.tab === t)
  );

  $('#login').hidden = t !== 'login';
  $('#register').hidden = t !== 'register';
}

document.querySelectorAll('.tab').forEach(x => {
  x.onclick = () => tab(x.dataset.tab);
});

function enter(p) {
  phone = p;
  $('#auth').hidden = true;
  $('#dash').hidden = false;
}

$('#register').onsubmit = e => {
  e.preventDefault();

  const p = $('#rp').value.trim();

  if (!valid(p)) {
    return alert('Enter 10 digits after +880.');
  }

  if ($('#rpass').value !== $('#confirm').value) {
    return alert('Passwords do not match.');
  }

  alert('Demo preview only: backend account creation is not connected yet.');

  enter('+880' + p);
};

$('#login').onsubmit = e => {
  e.preventDefault();

  const p = $('#lp').value.trim();

  if (!valid(p)) {
    return alert('Enter 10 digits after +880.');
  }

  alert('Demo preview only: backend login is not connected yet.');

  enter('+880' + p);
};

$('#forgot').onclick = () => {
  alert('Password reset will be added with backend authentication.');
};

$('#logout').onclick = () => {
  phone = '';
  $('#dash').hidden = true;
  $('#auth').hidden = false;
  tab('login');
};

$('#add').onclick = () => {
  balance += 1000;
  $('#balance').textContent = balance.toLocaleString();
  alert('1,000 virtual demo coins added.');
};

$('#details').onclick = () => {
  detail('Virtual demo coins only. Deposits and withdrawals are disabled.');
};

document.querySelectorAll('[data-view]').forEach(b => {
  b.onclick = () => {
    const views = {
      profile:
        'Member ID: W222-DEMO-10001<br>Phone: ' +
        (phone || 'Not signed in') +
        '<br>Account: Demo',

      history: 'No demo transactions yet.',
      offers: 'No offers published yet.',
      support: 'Support details will be configured by the site administrator.'
    };

    detail(views[b.dataset.view]);
  };
});

function detail(t) {
  $('#detail').innerHTML = t;
  $('#detail').hidden = false;
  $('#detail').scrollIntoView({ behavior: 'smooth' });
}
