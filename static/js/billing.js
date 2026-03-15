/**
 * MedAssist AI — Billing Module
 * Invoice calculator and invoice management
 */

document.addEventListener('DOMContentLoaded', function () {
  calculateTotal();

  // Create invoice form
  var form = document.getElementById('createInvoiceForm');
  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var formData = new FormData(form);
      var data = {};
      formData.forEach(function (value, key) {
        data[key] = parseFloat(value) || value;
      });

      try {
        var res = await fetch('/api/invoice/create/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        var result = await res.json();

        if (result.status === 'success') {
          alert(
            'Invoice created successfully!\n\n' +
            'Invoice ID: ' + result.invoice_id + '\n' +
            'Subtotal: ₹' + result.subtotal.toFixed(2) + '\n' +
            'Tax: ₹' + result.tax_amount.toFixed(2) + '\n' +
            'Total: ₹' + result.total_amount.toFixed(2)
          );
          window.location.reload();
        } else {
          alert('Error: ' + result.message);
        }
      } catch (err) {
        alert('Network error. Please try again.');
      }
    });
  }
});

function calculateTotal() {
  var fee = parseFloat(document.getElementById('calcFee').value) || 0;
  var med = parseFloat(document.getElementById('calcMed').value) || 0;
  var lab = parseFloat(document.getElementById('calcLab').value) || 0;
  var proc = parseFloat(document.getElementById('calcProc').value) || 0;
  var discount = parseFloat(document.getElementById('calcDiscount').value) || 0;
  var taxRate = parseFloat(document.getElementById('calcTax').value) || 0;

  var subtotal = fee + med + lab + proc;
  var taxable = subtotal - discount;
  var tax = taxable * (taxRate / 100);
  var total = taxable + tax;

  document.getElementById('previewSub').textContent = '₹' + subtotal.toFixed(2);
  document.getElementById('previewDisc').textContent = '−₹' + discount.toFixed(2);
  document.getElementById('previewTax').textContent = '₹' + tax.toFixed(2);
  document.getElementById('previewTotal').textContent = '₹' + total.toFixed(2);
}

async function markPaid(invoiceId) {
  if (!confirm('Mark this invoice as paid?')) return;

  try {
    var res = await fetch('/api/invoice/update/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoice_id: invoiceId, status: 'paid' })
    });
    var result = await res.json();

    if (result.status === 'success') {
      window.location.reload();
    } else {
      alert('Error: ' + result.message);
    }
  } catch (err) {
    alert('Network error.');
  }
}
