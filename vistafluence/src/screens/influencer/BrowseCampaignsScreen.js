import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/Themecontext';

const API_BASE = 'https://vistafluenceapp.onrender.com';
const DAY_MS = 1000 * 60 * 60 * 24;

const STATUS = {
  danger: '#FF4444',
  warning: '#F97316',
};

const PLANS = {
  Basic: {
    code: 'BASIC',
    price: 99,
    oldPrice: 125,
    discount: '20% OFF',
    perks: ['Higher Visibility', 'Apply For 6 Campaigns Monthly'],
  },
  Standard: {
    code: 'STANDARD',
    price: 199,
    oldPrice: 599,
    discount: '30% OFF',
    perks: ['Higher Visibility', 'Apply For 15 Campaigns Monthly', 'Direct Message'],
  },
  Advanced: {
    code: 'ADVANCE',
    price: 499,
    oldPrice: 1000,
    discount: '40% OFF',
    perks: [
      'Higher Visibility',
      'Apply For 40 Campaigns Monthly',
      'Direct Message',
      'Academy Course',
      'Profile Recommendation',
    ],
  },
  Premium: {
    code: 'PREMIUM',
    price: 899,
    oldPrice: 1800,
    discount: '50% OFF',
    perks: [
      'Higher Visibility',
      'Unlimited Campaigns',
      'Direct Message',
      'Academy Access',
      'Brand Recommendation',
      '3 Video Editing Credits',
    ],
  },
};

// Backend plan name ("Advanced" / "ADVANCE" / "advance") -> PLANS key
const resolvePlanKey = (value) => {
  if (!value) return null;
  const v = String(value).trim().toLowerCase();
  return (
    Object.keys(PLANS).find(
      (k) => k.toLowerCase() === v || PLANS[k].code.toLowerCase() === v
    ) || null
  );
};

// React Native ka `new URL()` incomplete hai, isliye manual parser
const parseReturnUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  const [base, rest = ''] = rawUrl.split('?');
  const cleanBase = base.split('#')[0].replace(/\/+$/, '');
  if (!cleanBase.endsWith('/payment-status')) return null;

  const query = rest.split('#')[0];
  const params = {};

  query.split('&').forEach((pair) => {
    if (!pair) return;
    const idx = pair.indexOf('=');
    const rawKey = idx === -1 ? pair : pair.slice(0, idx);
    const rawVal = idx === -1 ? '' : pair.slice(idx + 1);
    try {
      params[decodeURIComponent(rawKey.replace(/\+/g, ' '))] = decodeURIComponent(
        rawVal.replace(/\+/g, ' ')
      );
    } catch (e) {
      params[rawKey] = rawVal;
    }
  });

  return params;
};

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : 'N/A');

export default function SubscriptionCheckoutScreen({ navigation, route }) {
  const auth = useAuth();
  const { user } = auth;
  const { G } = useTheme();

  // AuthContext me jo bhi refresh function ho, use pick kar lega
  const refreshUser =
    [auth.refreshUser, auth.fetchUser, auth.getProfile, auth.reloadUser].find(
      (fn) => typeof fn === 'function'
    ) || null;

  const initialPlan = resolvePlanKey(route?.params?.plan) || 'Basic';

  const [selectedPlan, setSelectedPlan] = useState(initialPlan);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState('checkout');
  const [subscription, setSubscription] = useState(null);
  const [localSub, setLocalSub] = useState(null);
  const [failMessage, setFailMessage] = useState('');

  const [checkoutUrl, setCheckoutUrl] = useState(null);
  const [showWebView, setShowWebView] = useState(false);

  const paymentHandledRef = useRef(false);
  const paymentStartedRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ---------- Price ----------
  const plan = PLANS[selectedPlan];
  const gst = parseFloat((plan.price * 0.18).toFixed(2));
  const total = parseFloat((plan.price + gst).toFixed(2));

  // ---------- Current subscription ----------
  // Payment ke turant baad localSub use hota hai, jab tak context refresh na ho
  const sub = localSub || user?.subscription;
  const hasSub = !!(sub?.plan && String(sub?.status).toLowerCase() === 'active');
  const expiryDate = sub?.expiryDate ? new Date(sub.expiryDate) : null;
  const daysLeft = expiryDate
    ? Math.ceil((expiryDate.getTime() - Date.now()) / DAY_MS)
    : 0;

  // Sirf tab expired jab expiry date ho aur nikal chuki ho
  const isExpired = !!expiryDate && daysLeft <= 0;
  const isExpiringSoon = !!expiryDate && daysLeft > 0 && daysLeft <= 5;

  const statusColor = isExpired
    ? STATUS.danger
    : isExpiringSoon
    ? STATUS.warning
    : G.teal;

  const statusText = isExpired
    ? 'Expired'
    : isExpiringSoon
    ? `Expiring in ${daysLeft} days`
    : 'Active';

  const currentPlanKey = resolvePlanKey(sub?.plan);
  const unlimited = sub?.maxApplications === 9999;

  // ---------- Styles ----------
  const miniLabel = {
    color: G.textSub,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  };

  const sectionLabel = {
    color: G.gold,
    fontSize: 11,
    fontWeight: '900',
    marginTop: 10,
    marginBottom: 16,
    opacity: 0.8,
    paddingHorizontal: 20,
  };

  const cardStyle = {
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 16,
    backgroundColor: G.bgCard,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: G.borderAlt,
  };

  const inputStyle = {
    backgroundColor: G.bgCard,
    color: G.text,
    borderBottomWidth: 2,
    borderBottomColor: G.border,
    padding: 15,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 20,
  };

  // ---------- Small reusable pieces ----------
  const Divider = () => (
    <View style={{ width: 0.5, backgroundColor: G.border }} />
  );

  const Stat = ({ label, value, color, big }) => (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text
        style={{
          color: G.textSub,
          fontSize: 9,
          letterSpacing: 1,
          marginBottom: 4,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: color || G.text,
          fontWeight: big ? '900' : '700',
          fontSize: big ? 22 : 13,
        }}
      >
        {value}
      </Text>
    </View>
  );

  const PriceRow = ({ label, value, strong }) => (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 4,
        ...(strong
          ? {
              marginTop: 6,
              paddingTop: 8,
              borderTopWidth: 0.5,
              borderColor: G.border,
            }
          : {}),
      }}
    >
      <Text
        style={
          strong
            ? { color: G.gold, fontWeight: '800', fontSize: 15 }
            : { color: G.textSub, fontSize: 13 }
        }
      >
        {label}
      </Text>
      <Text
        style={
          strong
            ? { color: G.gold, fontWeight: '900', fontSize: 16 }
            : { color: G.text }
        }
      >
        {value}
      </Text>
    </View>
  );

  // ---------- Orders ----------
  const fetchOrders = useCallback(async () => {
    if (!user?._id) {
      setOrdersLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/instamojo/my-orders/${user._id}`);
      const data = await res.json();
      if (mountedRef.current) setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Orders fetch error:', err);
    } finally {
      if (mountedRef.current) {
        setOrdersLoading(false);
        setRefreshing(false);
      }
    }
  }, [user?._id]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Context me naya subscription aa gaya to local override hata do
  useEffect(() => {
    setLocalSub(null);
  }, [user?.subscription]);

  const onRefresh = () => {
    setRefreshing(true);
    if (refreshUser) {
      try {
        refreshUser();
      } catch (e) {
        console.log('refreshUser error:', e);
      }
    }
    fetchOrders();
  };

  // ---------- Start payment ----------
  const handlePayment = async () => {
    if (loading) return;

    if (!user?._id) {
      return Alert.alert('Error', 'Please login again.');
    }

    if (!name.trim() || !email.trim() || !phone.trim()) {
      return Alert.alert('Error', 'Please fill all fields');
    }

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      return Alert.alert('Error', 'Enter a valid email address.');
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      return Alert.alert('Error', 'Enter a valid 10-digit phone number.');
    }

    try {
      setLoading(true);

      paymentHandledRef.current = false;
      paymentStartedRef.current = false;
      setFailMessage('');
      setSubscription(null);

      const response = await fetch(`${API_BASE}/api/instamojo/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user._id,
          email: email.trim().toLowerCase(),
          userName: name.trim(),
          phone: phone.trim(),
          plan: {
            name: selectedPlan,
            code: plan.code,
            // NOTE: backend ko is price par bharosa nahi karna chahiye.
            // Backend ko plan name/code se price khud nikalna chahiye.
            price: total,
          },
        }),
      });

      const data = await response.json();

      if (data.success && data.url) {
        paymentStartedRef.current = true;
        setCheckoutUrl(data.url);
        setShowWebView(true);
      } else {
        Alert.alert('Payment Error', data.error || data.message || 'Something went wrong');
      }
    } catch (err) {
      console.error('Payment request error:', err);
      Alert.alert('Error', 'Payment request failed. Check your connection.');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  // ---------- Handle return URL ----------
  const handleReturnUrl = (rawUrl) => {
    const params = parseReturnUrl(rawUrl);
    if (!params) return false; // ye hamara return URL nahi hai

    if (paymentHandledRef.current) return true; // pehle hi handle ho chuka
    paymentHandledRef.current = true;

    const payment_id = params.payment_id;
    const payment_request_id = params.payment_request_id;
    const userId = params.userId || user?._id;
    const planCode = params.plan || plan.code;
    const paymentStatus = String(params.payment_status || '').toLowerCase();

    setShowWebView(false);
    setCheckoutUrl(null);

    if (paymentStatus === 'failed' || paymentStatus === 'failure') {
      setFailMessage('Payment was not completed.');
      setView('failed');
      return true;
    }

    if (payment_id && payment_request_id && userId && planCode) {
      verifyPayment(payment_id, payment_request_id, userId, planCode);
    } else {
      setFailMessage(
        'Payment result could not be received. If money was deducted, please contact support.'
      );
      setView('failed');
    }

    return true;
  };

  // ---------- Verify with backend ----------
  const verifyPayment = async (payment_id, payment_request_id, userId, planCode) => {
    setView('verifying');

    try {
      const res = await fetch(`${API_BASE}/api/instamojo/verify-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payment_id, payment_request_id, userId, planCode }),
      });

      const data = await res.json();

      if (!mountedRef.current) return;

      if (data.success && data.subscription) {
        setSubscription(data.subscription);
        setLocalSub(data.subscription); // current plan card turant update
        setView('success');

        fetchOrders();

        if (refreshUser) {
          try {
            refreshUser();
          } catch (e) {
            console.log('refreshUser error:', e);
          }
        }
      } else {
        setFailMessage(
          `${data.message || 'Payment could not be verified.'}\nPayment ID: ${payment_id}`
        );
        setView('failed');
      }
    } catch (err) {
      console.error('Payment verification error:', err);
      if (!mountedRef.current) return;
      setFailMessage(
        `Network error. Please check your connection.\nPayment ID: ${payment_id}`
      );
      setView('failed');
    }
  };

  // ---------- Modal manually band karna ----------
  const closeWebView = () => {
    setShowWebView(false);

    if (paymentStartedRef.current && !paymentHandledRef.current) {
      paymentStartedRef.current = false;
      fetchOrders();
      Alert.alert(
        'Payment window closed',
        'Agar paisa kat gaya hai to Payment History refresh karke dekhein ya support se contact karein.'
      );
    }
  };

  // ---------- WebView modal ----------
  const renderCheckoutWebView = () => (
    <Modal
      visible={showWebView}
      animationType="slide"
      onRequestClose={closeWebView}
    >
      <View style={{ flex: 1, backgroundColor: G.bg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingTop: 50,
            paddingHorizontal: 16,
            paddingBottom: 10,
          }}
        >
          <TouchableOpacity onPress={closeWebView} style={{ padding: 8 }}>
            <Text style={{ color: G.text, fontSize: 16, fontWeight: '700' }}>
              ✕ Close
            </Text>
          </TouchableOpacity>
        </View>

        {checkoutUrl && (
          <WebView
            source={{ uri: checkoutUrl }}
            onShouldStartLoadWithRequest={(request) => {
              // Return URL ko load hone se pehle pakad lo
              if (handleReturnUrl(request.url)) return false;
              return true;
            }}
            onNavigationStateChange={(navState) => handleReturnUrl(navState?.url)}
            startInLoadingState
            javaScriptEnabled
            domStorageEnabled
            renderLoading={() => (
              <View
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <ActivityIndicator size="large" color={G.gold} />
              </View>
            )}
          />
        )}
      </View>
    </Modal>
  );

  // =========================================================
  // VERIFYING SCREEN
  // =========================================================
  if (view === 'verifying') {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: G.bg,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <ActivityIndicator size="large" color={G.gold} />
        <Text style={{ color: G.textSub, marginTop: 16, fontSize: 15 }}>
          Verifying your payment...
        </Text>
        <Text style={{ color: G.textSub, marginTop: 6, fontSize: 12 }}>
          Please don't close the app
        </Text>
      </View>
    );
  }

  // =========================================================
  // FAILED SCREEN
  // =========================================================
  if (view === 'failed') {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: G.bg,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 30,
        }}
      >
        <Text style={{ fontSize: 60 }}>❌</Text>

        <Text
          style={{
            color: STATUS.danger,
            fontSize: 22,
            fontWeight: '900',
            letterSpacing: 1,
            textAlign: 'center',
            marginTop: 16,
          }}
        >
          PAYMENT FAILED
        </Text>

        <Text
          style={{
            color: G.textSub,
            textAlign: 'center',
            marginTop: 8,
            marginBottom: 8,
          }}
        >
          {failMessage}
        </Text>

        <Text
          style={{
            color: G.textSub,
            textAlign: 'center',
            fontSize: 11,
            marginBottom: 30,
          }}
        >
          If money was deducted, contact support with your payment ID.
        </Text>

        <TouchableOpacity
          style={{
            backgroundColor: G.gold,
            paddingVertical: 18,
            paddingHorizontal: 34,
            borderRadius: 8,
          }}
          activeOpacity={0.9}
          onPress={() => {
            paymentHandledRef.current = false;
            setView('checkout');
          }}
        >
          <Text
            style={{
              color: G.bg,
              fontWeight: '900',
              fontSize: 13,
              letterSpacing: 1,
            }}
          >
            TRY AGAIN
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // =========================================================
  // SUCCESS SCREEN
  // =========================================================
  if (view === 'success' && subscription) {
    const successKey = resolvePlanKey(subscription.plan);
    const sp = successKey ? PLANS[successKey] : null;
    const planLabel = successKey || subscription.plan;

    const expiry = subscription.expiryDate
      ? new Date(subscription.expiryDate).toDateString()
      : new Date(Date.now() + 30 * DAY_MS).toDateString();

    return (
      <View style={{ flex: 1, backgroundColor: G.bg }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 50 }}
        >
          <View
            style={{
              alignItems: 'center',
              paddingTop: 60,
              paddingBottom: 10,
            }}
          >
            <Text style={{ fontSize: 64 }}>🎉</Text>

            <Text
              style={{
                color: G.teal,
                fontWeight: '900',
                fontSize: 24,
                letterSpacing: 1,
                textAlign: 'center',
                marginTop: 12,
              }}
            >
              SUBSCRIPTION ACTIVATED
            </Text>

            <Text style={{ color: G.textSub, textAlign: 'center', marginTop: 6 }}>
              Welcome to Vistafluence {planLabel} Plan
            </Text>
          </View>

          <Text style={sectionLabel}>/ PLAN_DETAILS</Text>

          <View style={cardStyle}>
            {[
              ['Plan', planLabel],
              ['Validity', '30 Days'],
              ['Expiry', expiry],
              ['Status', 'Active'],
            ].map(([label, val]) => (
              <View
                key={label}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingVertical: 8,
                  borderBottomWidth: 0.5,
                  borderColor: G.border,
                }}
              >
                <Text style={{ color: G.textSub, fontSize: 13 }}>{label}</Text>
                <Text
                  style={{
                    color:
                      label === 'Status'
                        ? G.teal
                        : label === 'Plan'
                        ? G.gold
                        : G.text,
                    fontWeight: '700',
                    fontSize: 13,
                  }}
                >
                  {val}
                </Text>
              </View>
            ))}
          </View>

          <Text style={sectionLabel}>/ INCLUDED_FEATURES</Text>

          <View style={cardStyle}>
            {(sp?.perks || []).map((perk, i) => (
              <Text
                key={i}
                style={{ color: G.text, fontSize: 13, marginVertical: 5 }}
              >
                ✓ {perk}
              </Text>
            ))}
          </View>

          <TouchableOpacity
            style={{
              marginHorizontal: 20,
              marginTop: 10,
              backgroundColor: G.gold,
              padding: 20,
              height: 60,
              justifyContent: 'center',
              borderRadius: 8,
            }}
            activeOpacity={0.9}
            onPress={() => {
              setView('checkout');
              fetchOrders();
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  color: G.bg,
                  fontWeight: '900',
                  fontSize: 16,
                  letterSpacing: 1,
                }}
              >
                VIEW / CHANGE PLAN
              </Text>
              <Text style={{ color: G.bg, fontSize: 20, fontWeight: '900' }}>→</Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // =========================================================
  // MAIN CHECKOUT SCREEN
  // =========================================================
  return (
    <View style={{ flex: 1, backgroundColor: G.bg }}>
      <StatusBar barStyle="light-content" />

      {renderCheckoutWebView()}

      {/* Header */}
      <View
        style={{
          marginTop: 60,
          marginBottom: 20,
          paddingHorizontal: 20,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <TouchableOpacity
          style={{
            width: 36,
            height: 36,
            backgroundColor: G.bgCard,
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 12,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: G.borderAlt,
          }}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={{ color: G.text, fontSize: 18 }}>←</Text>
        </TouchableOpacity>

        <Text
          style={{
            fontSize: 24,
            fontWeight: '900',
            color: G.text,
            marginTop: 4,
          }}
        >
          MANAGE <Text style={{ color: G.gold }}>PLAN</Text>
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 60 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={G.gold}
          />
        }
      >
        {/* Current subscription */}
        <Text style={sectionLabel}>/ CURRENT_SUBSCRIPTION</Text>

        {hasSub && !isExpired ? (
          <View style={{ ...cardStyle, borderColor: statusColor }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: statusColor,
                  marginRight: 6,
                }}
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  letterSpacing: 1,
                  flex: 1,
                  color: statusColor,
                }}
              >
                {statusText.toUpperCase()}
              </Text>
              <Text style={{ fontSize: 13, fontWeight: '900', color: G.gold }}>
                {String(sub.plan).toUpperCase()} PLAN
              </Text>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
              <Stat label="START DATE" value={fmtDate(sub.startDate)} />
              <Divider />
              <Stat
                label="EXPIRY DATE"
                value={fmtDate(expiryDate)}
                color={statusColor}
              />
              <Divider />
              <Stat label="DAYS LEFT" value={daysLeft} color={statusColor} big />
            </View>

            <View
              style={{
                height: 4,
                backgroundColor: G.border,
                borderRadius: 2,
                marginTop: 14,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: statusColor,
                  width: `${Math.min(100, Math.max(2, (daysLeft / 30) * 100))}%`,
                }}
              />
            </View>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-around',
                marginTop: 14,
                paddingTop: 14,
                borderTopWidth: 0.5,
                borderColor: G.border,
              }}
            >
              <Stat label="USED" value={sub.applicationsUsed ?? 0} />
              <Divider />
              <Stat
                label="TOTAL"
                value={unlimited ? '∞' : sub.maxApplications ?? 0}
              />
              <Divider />
              <Stat
                label="REMAINING"
                color={G.teal}
                value={
                  unlimited
                    ? '∞'
                    : Math.max(
                        0,
                        (sub.maxApplications ?? 0) - (sub.applicationsUsed ?? 0)
                      )
                }
              />
            </View>

            {isExpiringSoon && (
              <View
                style={{
                  marginTop: 12,
                  padding: 10,
                  backgroundColor: 'rgba(249,115,22,0.1)',
                  borderRadius: 6,
                }}
              >
                <Text
                  style={{
                    color: STATUS.warning,
                    fontSize: 12,
                    textAlign: 'center',
                  }}
                >
                  ⚠ Renew now to avoid service interruption!
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={{ ...cardStyle, alignItems: 'center', paddingVertical: 28 }}>
            <Text style={{ fontSize: 36, marginBottom: 8 }}>
              {isExpired ? '⏰' : '📦'}
            </Text>

            <Text
              style={{
                color: G.text,
                fontSize: 15,
                fontWeight: '900',
                marginBottom: 4,
              }}
            >
              {isExpired
                ? `Expired on ${expiryDate.toLocaleDateString('en-IN')}`
                : 'No Active Plan'}
            </Text>

            <Text style={{ color: G.textSub, textAlign: 'center', fontSize: 12 }}>
              Choose a plan below and subscribe
            </Text>
          </View>
        )}

        {/* Payment history */}
        <Text style={sectionLabel}>/ PAYMENT_HISTORY</Text>

        {ordersLoading ? (
          <ActivityIndicator color={G.gold} style={{ marginVertical: 20 }} />
        ) : orders.length === 0 ? (
          <View style={{ ...cardStyle, alignItems: 'center', paddingVertical: 20 }}>
            <Text style={{ color: G.textSub, fontSize: 13 }}>No payments yet</Text>
          </View>
        ) : (
          orders.map((order, i) => {
            const ok = order.paymentStatus === 'SUCCESS';
            const pending = order.paymentStatus === 'PENDING';

            return (
              <View
                key={order._id || i}
                style={{
                  marginHorizontal: 20,
                  marginBottom: 10,
                  padding: 14,
                  backgroundColor: G.bgCard,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: G.borderAlt,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                  }}
                >
                  <View>
                    <Text style={{ color: G.text, fontWeight: '700', fontSize: 14 }}>
                      {order.plan} Plan
                    </Text>
                    <Text style={{ color: G.textSub, fontSize: 11, marginTop: 2 }}>
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: G.gold, fontWeight: '900', fontSize: 15 }}>
                      ₹{order.amount}
                    </Text>

                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 4,
                        marginTop: 4,
                        backgroundColor: ok
                          ? 'rgba(45,212,191,0.12)'
                          : pending
                          ? 'rgba(249,115,22,0.12)'
                          : 'rgba(255,68,68,0.12)',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '700',
                          color: ok
                            ? G.teal
                            : pending
                            ? STATUS.warning
                            : STATUS.danger,
                        }}
                      >
                        {ok ? '✓ Paid' : pending ? '… Pending' : '✗ Failed'}
                      </Text>
                    </View>
                  </View>
                </View>

                <Text
                  style={{
                    color: G.textSub,
                    fontSize: 10,
                    marginTop: 8,
                    letterSpacing: 0.5,
                  }}
                >
                  TXN: {order.transactionId || '—'}
                </Text>
              </View>
            );
          })
        )}

        {/* Plan picker */}
        <Text style={sectionLabel}>
          {hasSub && !isExpired ? '/ UPGRADE_OR_RENEW' : '/ CHOOSE_PLAN'}
        </Text>

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            paddingHorizontal: 15,
            gap: 10,
          }}
        >
          {Object.entries(PLANS).map(([key, p]) => {
            const active = selectedPlan === key;
            const isCurrent = hasSub && !isExpired && currentPlanKey === key;

            return (
              <TouchableOpacity
                key={key}
                style={{
                  width: '46%',
                  padding: 14,
                  backgroundColor: G.bgCard,
                  borderRadius: 12,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: active ? G.gold : isCurrent ? G.teal : G.borderAlt,
                }}
                onPress={() => setSelectedPlan(key)}
                activeOpacity={0.8}
              >
                {isCurrent && (
                  <Text
                    style={{
                      fontSize: 8,
                      color: G.teal,
                      fontWeight: '900',
                      letterSpacing: 1,
                      marginBottom: 4,
                    }}
                  >
                    CURRENT
                  </Text>
                )}

                <Text
                  style={{
                    color: G.text,
                    fontWeight: '800',
                    fontSize: 13,
                    letterSpacing: 0.5,
                  }}
                >
                  {key.toUpperCase()}
                </Text>

                <Text
                  style={{
                    color: G.gold,
                    fontSize: 20,
                    fontWeight: '900',
                    marginVertical: 4,
                  }}
                >
                  ₹{p.price}
                </Text>

                <Text
                  style={{
                    color: G.textSub,
                    fontSize: 11,
                    textDecorationLine: 'line-through',
                  }}
                >
                  ₹{p.oldPrice}
                </Text>

                <View
                  style={{
                    backgroundColor: G.gold,
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                    borderRadius: 4,
                    marginTop: 4,
                  }}
                >
                  <Text style={{ color: G.bg, fontSize: 9, fontWeight: '800' }}>
                    {p.discount}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Selected plan summary */}
        <View style={{ ...cardStyle, marginTop: 14 }}>
          <Text
            style={{
              color: G.text,
              fontSize: 18,
              fontWeight: '900',
              marginBottom: 10,
            }}
          >
            {selectedPlan} Plan
          </Text>

          {plan.perks.map((perk, i) => (
            <Text key={i} style={{ color: G.text, fontSize: 13, marginVertical: 3 }}>
              • {perk}
            </Text>
          ))}

          <View
            style={{
              marginTop: 14,
              borderTopWidth: 0.5,
              borderColor: G.border,
              paddingTop: 10,
            }}
          >
            <PriceRow label="Plan Price" value={`₹${plan.price}`} />
            <PriceRow label="GST (18%)" value={`₹${gst.toFixed(2)}`} />
            <PriceRow label="Total" value={`₹${total.toFixed(2)}`} strong />
          </View>
        </View>

        {/* Details form */}
        <Text style={sectionLabel}>/ YOUR_DETAILS</Text>

        <View style={{ paddingHorizontal: 20 }}>
          <Text style={miniLabel}>FULL NAME</Text>
          <TextInput
            style={inputStyle}
            placeholder="Enter your full name"
            placeholderTextColor={G.textSub}
            value={name}
            onChangeText={setName}
          />

          <Text style={miniLabel}>EMAIL ADDRESS</Text>
          <TextInput
            style={inputStyle}
            placeholder="you@example.com"
            placeholderTextColor={G.textSub}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={miniLabel}>PHONE NUMBER</Text>
          <TextInput
            style={{ ...inputStyle, marginBottom: 10 }}
            placeholder="10-digit mobile number"
            placeholderTextColor={G.textSub}
            value={phone}
            onChangeText={(t) => setPhone(t.replace(/[^0-9]/g, ''))}
            keyboardType="phone-pad"
            maxLength={10}
          />
        </View>

        {/* Pay button */}
        <TouchableOpacity
          style={{
            marginHorizontal: 20,
            marginTop: 10,
            backgroundColor: G.gold,
            padding: 20,
            height: 60,
            justifyContent: 'center',
            borderRadius: 8,
            opacity: loading ? 0.7 : 1,
          }}
          activeOpacity={0.9}
          onPress={handlePayment}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={G.bg} />
          ) : (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  color: G.bg,
                  fontWeight: '900',
                  fontSize: 16,
                  letterSpacing: 1,
                }}
              >
                PAY ₹{total.toFixed(2)} & ACTIVATE
              </Text>
              <Text style={{ color: G.bg, fontSize: 20, fontWeight: '900' }}>→</Text>
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}