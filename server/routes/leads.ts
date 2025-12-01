import express from 'express';
import { z } from 'zod';
import WhatsAppNotificationService from '../services/whatsappNotification.js';
import GoogleSheetsService from '../../services/googleSheetsService.js';
import Lead from '../../models/Lead.js';

const router = express.Router();
const whatsappService = new WhatsAppNotificationService();
const googleSheetsService = new GoogleSheetsService();

// Lead data validation schema
const LeadSchema = z.object({
  serviceCategory: z.string(),
  serviceType: z.string().optional(),
  businessType: z.string().optional(),
  homeType: z.string().optional(),
  area: z.string().optional(),
  pincode: z.string(),
  name: z.string(),
  phone: z.string(),
  selectedPackage: z.string().optional(),
  customRequest: z.string().optional(),
  timestamp: z.string().optional()
});

// Store lead
router.post('/leads', async (req, res) => {
  try {
    const leadData = LeadSchema.parse(req.body);

    console.log('📝 [Leads] Received new lead request:', leadData.name);

    // Create new lead in MongoDB
    console.log('⏳ [Leads] Saving to MongoDB...');
    const newLead = await Lead.create({
      ...leadData,
      timestamp: leadData.timestamp ? new Date(leadData.timestamp) : new Date()
    });
    console.log('✅ [Leads] Saved to MongoDB with ID:', newLead._id);

    // Send to Google Sheets
    try {
      console.log('⏳ [Leads] Sending to Google Sheets...');
      await googleSheetsService.appendLead(leadData);
      console.log('✅ [Leads] Sent to Google Sheets');
    } catch (sheetError) {
      console.error('❌ [Leads] Failed to save to Google Sheets:', sheetError);
    }

    // Send WhatsApp notification to admin
    try {
      console.log('⏳ [Leads] Sending WhatsApp notification...');
      await whatsappService.sendNewLeadNotification({
        name: leadData.name,
        phone: leadData.phone,
        serviceCategory: leadData.serviceCategory,
        serviceType: leadData.serviceType,
        area: leadData.area,
        pincode: leadData.pincode,
        selectedPackage: leadData.selectedPackage,
        customRequest: leadData.customRequest
      });
      console.log('✅ [Leads] WhatsApp notification sent successfully');
    } catch (notificationError) {
      console.error('❌ [Leads] Failed to send WhatsApp notification:', notificationError);
    }

    res.status(201).json({
      success: true,
      message: 'Lead stored successfully',
      leadId: newLead._id
    });
  } catch (error) {
    console.error('Error creating lead:', error);
    res.status(400).json({
      success: false,
      message: 'Invalid lead data',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get all leads
router.get('/leads', async (req, res) => {
  try {
    const leads = await Lead.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      leads: leads,
      count: leads.length,
      source: 'mongodb'
    });
  } catch (error) {
    console.error('Error fetching leads:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leads'
    });
  }
});

// Get lead by ID
router.get('/leads/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const lead = await Lead.findById(id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }

    res.json({
      success: true,
      lead: lead
    });
  } catch (error) {
    console.error('Error fetching lead:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lead'
    });
  }
});

// Update lead
router.patch('/leads/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const updatedLead = await Lead.findByIdAndUpdate(id, updateData, { new: true });

    if (!updatedLead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }

    res.json({
      success: true,
      message: 'Lead updated successfully',
      lead: updatedLead
    });
  } catch (error) {
    console.error('Error updating lead:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update lead'
    });
  }
});

// Delete lead
router.delete('/leads/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await Lead.findByIdAndDelete(id);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }

    res.json({
      success: true,
      message: 'Lead deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting lead:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete lead'
    });
  }
});

// Export leads to CSV format
router.get('/leads/export', async (req, res) => {
  try {
    const leads = await Lead.find().sort({ createdAt: -1 });
    const csvData = leads.map(lead => ({
      'ID': lead._id || 'N/A',
      'Date': lead.timestamp ? new Date(lead.timestamp).toLocaleDateString() : 'N/A',
      'Time': lead.timestamp ? new Date(lead.timestamp).toLocaleTimeString() : 'N/A',
      'Name': lead.name || 'N/A',
      'Phone': lead.phone || 'N/A',
      'Service Category': lead.serviceCategory || 'N/A',
      'Service Type': lead.serviceType || 'N/A',
      'Business Type': lead.businessType || 'N/A',
      'Home Type': lead.homeType || 'N/A',
      'Area': lead.area || 'N/A',
      'Pincode': lead.pincode || 'N/A',
      'Selected Package': lead.selectedPackage || 'N/A',
      'Custom Request': lead.customRequest || 'N/A'
    }));

    res.json({
      success: true,
      data: csvData,
      count: csvData.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error exporting leads',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Health check
router.get('/health', async (req, res) => {
  try {
    const count = await Lead.countDocuments();
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      leadsCount: count,
      source: 'mongodb'
    });
  } catch (error) {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      leadsCount: 'unknown',
      source: 'mongodb',
      error: 'DB connection issue'
    });
  }
});

export default router;
