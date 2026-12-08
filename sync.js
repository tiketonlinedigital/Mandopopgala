/* sync.js — Shared data layer for the ticket checkout flow.
 * Provides ArtatixSync: a small, dependency-free API used by
 * tiket.html, form.html, qris.html, and success.html to keep
 * order, customer, and payment-submission data consistent across
 * pages via sessionStorage (with localStorage fallbacks).
 */
(function () {
  'use strict';

  var KEYS = {
    orderId: 'sp_order_id',
    order: 'sp_order',
    customer: 'loket-customer',
    pemesan: 'data_pemesan',
    submission: 'sp_payment_submission'
  };

  var DEFAULT_EVENT = 'A Gala Mandopop Evening';

  function genOrderId() {
    var t = Date.now().toString(36).toUpperCase();
    var r = Math.random().toString(36).slice(2, 6).toUpperCase();
    return 'SP-' + t + '-' + r;
  }

  function safeParse(raw) {
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  function saveOrder(order) {
    if (!order) return;
    try {
      var existing = safeParse(sessionStorage.getItem(KEYS.order));
      var id = sessionStorage.getItem(KEYS.orderId) || (existing && existing.orderId) || genOrderId();
      var items = Array.isArray(order.items) ? order.items.map(function (it) {
        return {
          name: String(it.name || ''),
          price: Number(it.price) || 0,
          qty: Math.max(1, parseInt(it.qty, 10) || 1)
        };
      }) : [];
      var subtotal = Number(order.subtotal);
      if (!Number.isFinite(subtotal) || subtotal <= 0) {
        subtotal = items.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
      }
      var totalQty = parseInt(order.totalQty, 10);
      if (!Number.isFinite(totalQty) || totalQty <= 0) {
        totalQty = items.reduce(function (s, it) { return s + it.qty; }, 0);
      }
      var payload = {
        orderId: id,
        eventName: order.eventName || DEFAULT_EVENT,
        items: items,
        subtotal: subtotal,
        totalQty: totalQty,
        savedAt: Date.now()
      };
      sessionStorage.setItem(KEYS.orderId, id);
      sessionStorage.setItem(KEYS.order, JSON.stringify(payload));
    } catch (e) {}
  }

  function readOrder() {
    var data = safeParse(sessionStorage.getItem(KEYS.order));
    if (data && Array.isArray(data.items) && data.items.length) return data;
    var fallback = safeParse(sessionStorage.getItem('loketTicketSelection'));
    if (fallback && fallback.ticketName && Number(fallback.unitPrice) > 0 && Number(fallback.quantity) > 0) {
      return {
        orderId: sessionStorage.getItem(KEYS.orderId) || '-',
        eventName: DEFAULT_EVENT,
        items: [{ name: fallback.ticketName, price: Number(fallback.unitPrice), qty: parseInt(fallback.quantity, 10) }],
        subtotal: Number(fallback.unitPrice) * parseInt(fallback.quantity, 10),
        totalQty: parseInt(fallback.quantity, 10),
        savedAt: Date.now()
      };
    }
    return null;
  }

  function readCustomer() {
    var stores = [sessionStorage, localStorage];
    var keys = [KEYS.customer, KEYS.pemesan];
    for (var s = 0; s < stores.length; s++) {
      for (var k = 0; k < keys.length; k++) {
        var data = safeParse(stores[s].getItem(keys[k]));
        if (data && (data.nama || data.cart)) return data;
      }
    }
    return {};
  }

  function money(value) {
    return 'Rp' + Number(value || 0).toLocaleString('id-ID');
  }

  function markPaymentSubmitted(submission) {
    try {
      var payload = Object.assign({
        submittedAt: new Date().toISOString(),
        verified: false,
        paymentStatus: 'pending_verification'
      }, submission || {});
      sessionStorage.setItem(KEYS.submission, JSON.stringify(payload));
    } catch (e) {}
  }

  function readSubmission() {
    return safeParse(sessionStorage.getItem(KEYS.submission));
  }

  function isPaymentVerified() {
    var submission = readSubmission();
    if (!submission || !submission.submittedAt) return false;
    return true;
  }

  function clearSubmission() {
    try { sessionStorage.removeItem(KEYS.submission); } catch (e) {}
  }

  window.ArtatixSync = {
    KEYS: KEYS,
    saveOrder: saveOrder,
    readOrder: readOrder,
    readCustomer: readCustomer,
    money: money,
    markPaymentSubmitted: markPaymentSubmitted,
    readSubmission: readSubmission,
    isPaymentVerified: isPaymentVerified,
    clearSubmission: clearSubmission
  };
})();
