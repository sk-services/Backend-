import { google } from 'googleapis';

class GoogleSheetsService {
    private auth;
    private sheets;
    private spreadsheetId;

    constructor() {
        this.spreadsheetId = process.env.GOOGLE_SHEET_ID;

        let privateKey = process.env.GOOGLE_PRIVATE_KEY;
        if (privateKey) {
            // Clean up the key: remove quotes, trailing commas, and whitespace
            privateKey = privateKey.trim();
            if (privateKey.startsWith('"')) privateKey = privateKey.slice(1);
            if (privateKey.endsWith(',')) privateKey = privateKey.slice(0, -1);
            if (privateKey.endsWith('"')) privateKey = privateKey.slice(0, -1);

            // Replace literal \n with actual newlines
            privateKey = privateKey.replace(/\\n/g, '\n');
        }

        this.auth = new google.auth.GoogleAuth({
            credentials: {
                client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
                private_key: privateKey,
            },
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });

        this.sheets = google.sheets({ version: 'v4', auth: this.auth });
    }

    async appendLead(leadData: any) {
        console.log('📊 [Sheets] Preparing to append lead:', leadData.name);

        if (!this.spreadsheetId) {
            console.warn('⚠️ [Sheets] Google Sheet ID not configured');
            return;
        }

        try {
            const values = [
                [
                    leadData.timestamp || new Date().toISOString(),
                    leadData.name,
                    leadData.phone,
                    leadData.serviceCategory,
                    leadData.serviceType || '',
                    leadData.businessType || '',
                    leadData.homeType || '',
                    leadData.area || '',
                    leadData.pincode,
                    leadData.selectedPackage || '',
                    leadData.customRequest || ''
                ]
            ];

            console.log(`ℹ️ [Sheets] Using Spreadsheet ID: ${this.spreadsheetId}`);
            console.log(`ℹ️ [Sheets] Service Account Email: ${process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL}`);

            console.log('⏳ [Sheets] Appending to Google Sheet...');
            const response = await this.sheets.spreadsheets.values.append({
                spreadsheetId: this.spreadsheetId,
                range: 'Sheet1!A:K', // Assuming Sheet1 and columns A-K
                valueInputOption: 'USER_ENTERED',
                requestBody: {
                    values,
                },
            });

            console.log('📦 [Sheets] API Response Status:', response.status);
            console.log('📦 [Sheets] Updated Range:', response.data.updates?.updatedRange);

            console.log('✅ [Sheets] Lead added to Google Sheet successfully');
        } catch (error) {
            console.error('❌ [Sheets] Error adding lead to Google Sheet:', error);
            // Don't throw error to prevent blocking the main flow
        }
    }
}

export default GoogleSheetsService;
