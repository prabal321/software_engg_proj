import express from 'express';
import { supabase } from '../supabaseClient.js';

const router = express.Router();

/**
 * GET /debug/system-settings
 * Debug route to verify system_settings access
 */
router.get('/system-settings', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('system_settings')
      .select('*');

    return res.json({
      success: true,
      data,
      error,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Server crash',
      error: err.message,
    });
  }
});

export default router;
