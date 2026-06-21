require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { supabase } = require('./supabaseClient');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// Basic health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend is running correctly.' });
});

// Telemetry endpoint for STM32 flow sensor data
app.post('/api/readings', async (req, res) => {
  const { client_id, liters_consumed, timestamp } = req.body;

  if (!client_id) {
    return res.status(400).json({ error: 'Missing client_id in request payload.' });
  }
  if (typeof liters_consumed === 'undefined') {
    return res.status(400).json({ error: 'Missing liters_consumed in request payload.' });
  }

  // Liters are now computed directly on the STM32 edge device
  const litersConsumed = Number(liters_consumed);

  const recordedAt = timestamp ? new Date(timestamp).toISOString() : new Date().toISOString();

  try {
    // Resolve device_id from client_id
    let { data: devices } = await supabase
      .from('devices')
      .select('id')
      .eq('client_id', client_id)
      .limit(1);
      
    let resolvedDeviceId;
    if (!devices || devices.length === 0) {
      // Auto-register a device for this client if they don't have one
      const { data: newDev, error: devErr } = await supabase
         .from('devices')
         .insert({ client_id, is_connected: true })
         .select()
         .single();
         
      if (devErr) return res.status(500).json({ error: 'Failed to auto-register device for client.' });
      resolvedDeviceId = newDev.id;
    } else {
      resolvedDeviceId = devices[0].id;
    }

    // 1. Insert the reading row in the readings database table
    const { data: readingData, error: readingError } = await supabase
      .from('readings')
      .insert({
        device_id: resolvedDeviceId,
        liters_consumed: litersConsumed,
        is_billed: false,
        recorded_at: recordedAt
      })
      .select();

    if (readingError) {
      console.error('Error inserting reading into Supabase:', readingError);
      return res.status(500).json({ error: 'Failed to insert reading into database.', details: readingError.message });
    }

    // 2. Set device to connected (online status)
    const { error: deviceError } = await supabase
      .from('devices')
      .update({ is_connected: true })
      .eq('id', resolvedDeviceId);

    if (deviceError) {
      console.error('Error updating device connected status:', deviceError);
    }

    return res.status(201).json({
      success: true,
      message: 'Telemetry successfully received and recorded.',
      calculated_liters: litersConsumed,
      recorded_at: recordedAt,
      data: readingData
    });
  } catch (err) {
    console.error('Unhandled telemetry endpoint error:', err);
    return res.status(500).json({ error: 'Internal server error processing request.' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
