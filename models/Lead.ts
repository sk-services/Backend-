import mongoose from 'mongoose';

const leadSchema = new mongoose.Schema({
    serviceCategory: { type: String, required: true },
    serviceType: { type: String },
    businessType: { type: String },
    homeType: { type: String },
    area: { type: String },
    pincode: { type: String, required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    selectedPackage: { type: String },
    customRequest: { type: String },
    timestamp: { type: Date, default: Date.now }
}, {
    timestamps: true
});

const Lead = mongoose.model('Lead', leadSchema);

export default Lead;
