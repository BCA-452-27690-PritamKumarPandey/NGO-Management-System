import Donation from '../../models/Donation.js';
import User from '../../models/User.js';
import { calculateDonationAmount, getPricePerUnit } from '../../config/pricing.js';
import { sendMail } from '../../utils/email.js';

// Generate and send invoice email
const sendInvoiceEmail = async (req, res) => {
  try {
    const { donationId } = req.body;

    // Find the donation with populated donor and campaign information
    const donation = await Donation.findById(donationId)
      .populate('donorId', 'name email phone address')
      .populate('campaignId', 'title');

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found'
      });
    }

    if (!donation.donorId || !donation.donorId.email) {
      return res.status(400).json({
        success: false,
        message: 'Donor email not found'
      });
    }

    // Calculate the amount based on fixed price and quantity
    const totalAmount = calculateDonationAmount(donation.type, donation.quantity, donation.paymentAmount);
    const pricePerUnit = getPricePerUnit(donation.type);

    // Generate invoice number
    const invoiceNumber = `INV-${donation._id.toString().slice(-8).toUpperCase()}`;
    const invoiceDate = new Date().toLocaleDateString();
    const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString();

    // Generate invoice HTML
    const invoiceHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Invoice ${invoiceNumber}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f5f5f5;
          }
          .invoice-container {
            background: white;
            padding: 40px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 40px;
            border-bottom: 2px solid #e0e0e0;
            padding-bottom: 20px;
          }
          .invoice-title {
            font-size: 36px;
            font-weight: bold;
            color: #333;
            margin: 0;
          }
          .invoice-details {
            font-size: 14px;
            color: #666;
            margin-top: 10px;
          }
          .total-amount {
            background: linear-gradient(135deg, #10b981, #059669);
            color: white;
            padding: 20px;
            border-radius: 10px;
            text-align: center;
          }
          .total-amount .label {
            font-size: 14px;
            margin-bottom: 5px;
          }
          .total-amount .amount {
            font-size: 32px;
            font-weight: bold;
          }
          .section {
            margin-bottom: 30px;
          }
          .section-title {
            font-size: 18px;
            font-weight: bold;
            color: #333;
            margin-bottom: 15px;
          }
          .info-box {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            border-left: 4px solid #10b981;
          }
          .info-box p {
            margin: 5px 0;
            color: #555;
          }
          .info-box .name {
            font-weight: bold;
            color: #333;
            font-size: 16px;
          }
          .table-container {
            border: 1px solid #e0e0e0;
            border-radius: 8px;
            overflow: hidden;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
          th {
            background: #f8f9fa;
            padding: 15px;
            text-align: left;
            font-weight: bold;
            color: #333;
            border-bottom: 1px solid #e0e0e0;
          }
          td {
            padding: 15px;
            border-bottom: 1px solid #e0e0e0;
          }
          .type-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: bold;
            text-transform: uppercase;
          }
          .type-money {
            background: #d1fae5;
            color: #065f46;
          }
          .type-items {
            background: #dbeafe;
            color: #1e40af;
          }
          .summary {
            margin-top: 20px;
            padding-top: 20px;
            border-top: 2px solid #e0e0e0;
          }
          .summary-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
          }
          .summary-row.total {
            font-size: 18px;
            font-weight: bold;
            color: #333;
            padding-top: 10px;
            border-top: 1px solid #e0e0e0;
          }
          .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e0e0e0;
            color: #666;
            font-size: 14px;
          }
          .payment-info {
            background: #f0fdf4;
            border: 1px solid #bbf7d0;
            border-radius: 8px;
            padding: 20px;
          }
          .payment-info .grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
          }
          .payment-info .item {
            font-size: 14px;
          }
          .payment-info .label {
            color: #666;
            margin-bottom: 3px;
          }
          .payment-info .value {
            font-weight: bold;
            color: #333;
          }
        </style>
      </head>
      <body>
        <div class="invoice-container">
          <div class="header">
            <div>
              <h1 class="invoice-title">INVOICE</h1>
              <div class="invoice-details">
                <p>Invoice Number: <strong>${invoiceNumber}</strong></p>
                <p>Invoice Date: <strong>${invoiceDate}</strong></p>
                <p>Due Date: <strong>${dueDate}</strong></p>
              </div>
            </div>
            <div class="total-amount">
              <div class="label">TOTAL AMOUNT</div>
              <div class="amount">₹${totalAmount}</div>
            </div>
          </div>

          <div class="section">
            <h3 class="section-title">From:</h3>
            <div class="info-box">
              <p class="name">NGO Organization</p>
              <p>123 NGO Street, Charity City</p>
              <p>contact@ngo.org | +91 98765 43210</p>
              <p>NGO Reg: NGO-123456</p>
            </div>
          </div>

          <div class="section">
            <h3 class="section-title">Bill To:</h3>
            <div class="info-box">
              <p class="name">${donation.donorId.name}</p>
              <p>${donation.donorId.email}</p>
              <p>${donation.donorId.phone || 'N/A'}</p>
              <p>${donation.donorId.address || 'N/A'}</p>
            </div>
          </div>

          <div class="section">
            <h3 class="section-title">Donation Details:</h3>
            <div class="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Description</th>
                    <th style="text-align: center;">Type</th>
                    <th style="text-align: center;">Quantity</th>
                    <th style="text-align: right;">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <div>
                        <strong>${donation.type === 'money' ? 'Monetary Donation' : 'Item Donation'}</strong>
                        <div style="font-size: 12px; color: #666; margin-top: 3px;">
                          ${donation.type === 'money'
        ? 'Cash donation for NGO causes'
        : `Item: ${donation.itemType || 'General Items'}`
      }
                        </div>
                        ${donation.campaignId ? `
                          <div style="font-size: 12px; color: #d97706; margin-top: 3px;">
                            Campaign: ${donation.campaignId.title}
                          </div>
                        ` : ''}
                      </div>
                    </td>
                    <td style="text-align: center;">
                      <span class="type-badge ${donation.type === 'money' ? 'type-money' : 'type-items'}">
                        ${donation.type === 'money' ? 'Money' : 'Items'}
                      </span>
                    </td>
                    <td style="text-align: center;">${donation.quantity}</td>
                    <td style="text-align: right; font-weight: bold;">
                      ₹${totalAmount}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          ${donation.paymentStatus ? `
          <div class="section">
            <h3 class="section-title">Payment Information:</h3>
            <div class="payment-info">
              <div class="grid">
                <div class="item">
                  <div class="label">Payment Method:</div>
                  <div class="value">${donation.paymentMethod || 'N/A'}</div>
                </div>
                <div class="item">
                  <div class="label">Payment Status:</div>
                  <div class="value" style="color: #059669;">${donation.paymentStatus}</div>
                </div>
                <div class="item">
                  <div class="label">Transaction ID:</div>
                  <div class="value" style="font-family: monospace; font-size: 12px;">
                    ${donation.paymentId || 'N/A'}
                  </div>
                </div>
                <div class="item">
                  <div class="label">Payment Date:</div>
                  <div class="value">
                    ${donation.paymentDate ? new Date(donation.paymentDate).toLocaleDateString() : invoiceDate}
                  </div>
                </div>
              </div>
            </div>
          </div>
          ` : ''}

          <div class="summary">
            <div class="summary-row">
              <span>Subtotal:</span>
              <span>₹${totalAmount}</span>
            </div>
            <div class="summary-row">
              <span>Tax (0%):</span>
              <span>₹0</span>
            </div>
            <div class="summary-row total">
              <span>Total:</span>
              <span>₹${totalAmount}</span>
            </div>
          </div>

          <div class="footer">
            <p><strong>Thank you for your generous donation!</strong></p>
            <p>This invoice is automatically generated and serves as a receipt for your donation.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send invoice email
    await sendMail({
      to: donation.donorId.email,
      subject: `Invoice ${invoiceNumber} - Donation Receipt`,
      html: invoiceHtml
    });

    res.json({
      success: true,
      message: 'Invoice sent successfully',
      data: {
        invoiceNumber,
        invoiceDate,
        donorEmail: donation.donorId.email
      }
    });

  } catch (error) {
    console.error('Invoice email error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send invoice',
      error: error.message
    });
  }
};

export {
  sendInvoiceEmail
};
