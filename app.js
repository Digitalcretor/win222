
const $ = s => document.querySelector(s);

let balance = 10000;
let phone = '';
let currentUser = null;
let token = localStorage.getItem('win222_token') || '';

const valid = p => /^1\d{9}$/.test(p);

async function authRequest(action, data = {}) {
  const response = await fetch('/.netlify/functions/auth', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({ action, ...data })
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || 'Something went wrong.');
  }

  return result;
}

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

function enter(user) {
  currentUser = user;
  phone = user.phone;

  $('#auth').hidden = true;
  $('#dash').hidden = false;

  if ($('#balance')) {
    $('#balance').textContent = balance.toLocaleString();
  }
}

$('#register').onsubmit = async e => {
  e.preventDefault();

  const p = $('#rp').value.trim();

  if (!valid(p)) {
    return alert('Enter 10 digits after +880.');
  }

  if ($('#rpass').value !== $('#confirm').value) {
    return alert('Passwords do not match.');
  }

  try {
    const result = await authRequest('register', {
      phone: '+880' + p,
      password: $('#rpass').value
    });

    alert('Registration successful! Please sign in.');

    $('#rp').value = '';
    $('#rpass').value = '';
    $('#confirm').value = '';

    tab('login');
    $('#lp').value = p;

  } catch (error) {
    alert(error.message);
  }
};

$('#login').onsubmit = async e => {
  e.preventDefault();

  const p = $('#lp').value.trim();

  if (!valid(p)) {
    return alert('Enter 10 digits after +880.');
  }

  try {
    const result = await authRequest('login', {
      phone: '+880' + p,
      password: $('#lpass').value
    });

    token = result.token;
    localStorage.setItem('win222_token', token);

    enter(result.user);

    alert('Login successful!');

  } catch (error) {
    alert(error.message);
  }
};

async function restoreSession() {
  if (!token) return;

  try {
    const result = await authRequest('verify');
    enter(result.user);
  } catch (error) {
    token = '';
    localStorage.removeItem('win222_token');
  }
}

$('#forgot').onclick = () => {
  alert('For password reset, please contact the administrator for identity verification.');
};

$('#logout').onclick = () => {
  token = '';
  phone = '';
  currentUser = null;

  localStorage.removeItem('win222_token');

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
        'Member ID: ' +
        (currentUser?.id || 'Not available') +
        '<br>Phone: ' +
        (phone || 'Not signed in') +
        '<br>Account: Registered',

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

restoreSession();
