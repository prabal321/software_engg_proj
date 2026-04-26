import { supabase } from '../supabaseClient.js';

/**
 * Role constants – KEEP THESE IN SYNC WITH DB ENUM
 */
export const ROLES = {
  STUDENT: 'student',
  INSTRUCTOR: 'instructor',
  FA: 'fa', // change ONLY if your enum uses something else
  ADMIN: 'admin',
};

/**
 * Require one or more roles
 * Usage:
 *   requireRole(ROLES.FA)
 *   requireRole([ROLES.INSTRUCTOR, ROLES.FA])
 */
export function requireRole(allowedRoles) {
  const allowed = Array.isArray(allowedRoles)
    ? allowedRoles
    : [allowedRoles];

  return async (req, res, next) => {
    try {
      if (!req.user?.id) {
        return res.status(401).json({ error: 'Unauthenticated' });
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', req.user.id)
        .single();

      if (error || !data) {
        return res.status(403).json({ error: 'Profile not found' });
      }

      const userRole = data.role;

      if (!allowed.includes(userRole)) {
        return res.status(403).json({
          error: `Forbidden: requires role ${allowed.join(
            ' or '
          )}, but user has role ${userRole}`,
        });
      }

      // Attach role for downstream handlers
      req.user.role = userRole;

      next();
    } catch (err) {
      console.error('ROLE MIDDLEWARE ERROR:', err);
      return res.status(500).json({ error: 'Role verification failed' });
    }
  };
}
