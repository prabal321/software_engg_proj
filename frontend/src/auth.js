export function setAuth(token, role) {
  localStorage.setItem('access_token', token);
  localStorage.setItem('user_role', role);
}

export function clearAuth() {
  localStorage.removeItem('access_token');
  localStorage.removeItem('user_role');
}

export function getAuth() {
  return {
    token: localStorage.getItem('access_token'),
    role: localStorage.getItem('user_role'),
  };
}
