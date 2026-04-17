/**
 * logout helper
 * - Clears stored user, emits `userChanged` event and optionally navigates to login
 */
export function logout(navigate) {
  localStorage.removeItem("user");
  // Notify app of user change so components can update without refresh
  try {
    window.dispatchEvent(new Event('userChanged'));
  } catch (e) { }
  if (navigate) navigate("/login");
}