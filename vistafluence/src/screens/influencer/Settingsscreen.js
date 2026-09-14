import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar, Alert, ActivityIndicator,
} from 'react-native';
import { useTheme } from '../../context/Themecontext';
import { useAuth } from '../../context/AuthContext';

const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'https://vistafluenceapp.onrender.com';
const GRACE_DAYS = 7;

export default function SettingsScreen({ navigation }) {
  const { G } = useTheme();
  const { logout, token } = useAuth();

  const [deletionStatus, setDeletionStatus] = useState(null); 
  const [statusLoading, setStatusLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchDeletionStatus = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/account/delete-status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setDeletionStatus(data);
    } catch (err) {
      console.log('delete-status fetch error:', err.message);
    } finally {
      setStatusLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchDeletionStatus(); }, [fetchDeletionStatus]);

  const handleLogout = () =>
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout },
    ]);

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      `Are you sure you want to delete your account?
Your account will be permanently deleted after ${GRACE_DAYS} days. You can log in anytime during this period to cancel the deletion request.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete My Account',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              const res = await fetch(`${API_BASE}/api/account/delete-request`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              });
              const data = await res.json();
              if (data.success) {
                Alert.alert('Request Received', data.message);
                fetchDeletionStatus();
              } else {
                Alert.alert('Error', data.message || 'Kuch galat ho gaya.');
              }
            } catch (err) {
              Alert.alert('Network Error', err.message);
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleCancelDeletion = () => {
    Alert.alert('Cancel Deletion', 'Kya aap apni account deletion request cancel karna chahte hain?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel It',
        onPress: async () => {
          setActionLoading(true);
          try {
            const res = await fetch(`${API_BASE}/api/account/delete-cancel`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            if (data.success) {
              Alert.alert('✅ Cancelled', data.message);
              fetchDeletionStatus();
            } else {
              Alert.alert('Error', data.message || 'Kuch galat ho gaya.');
            }
          } catch (err) {
            Alert.alert('Network Error', err.message);
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  const ITEMS = [
    {
      icon: '📤',
      label: 'Invite Friends',
      sub: 'Share app with your network',
      onPress: () => navigation.navigate('InviteFriends'),
    },
    {
      icon: '🌙',
      label: 'Dark Mode',
      sub: 'Toggle app appearance',
      onPress: () => navigation.navigate('DarkMode'),
    },
    {
      icon: 'ℹ️',
      label: 'About',
      sub: 'App version & info',
      onPress: () => navigation.navigate('About'),
    },
    {
      icon: '❓',
      label: 'Help & Support',
      sub: 'FAQs & contact us',
      onPress: () => navigation.navigate('HelpSupport'),
    },
    {
      icon: '📄',
      label: 'Terms & Conditions',
      sub: 'Read our terms',
      onPress: () => navigation.navigate('Terms'),
    },
    {
      icon: '⚠️',
      label: 'Disclaimer',
      sub: 'Important disclaimers',
      onPress: () => navigation.navigate('Disclaimer'),
    },
    {
      icon: '🔒',
      label: 'Privacy Policy',
      sub: 'How we protect your privacy',
      onPress: () => navigation.navigate('PrivacyPolicy'),
    },
  ];

  const s = makeStyles(G);
  const isPendingDeletion = deletionStatus?.deletionRequested;
  const scheduledDate = deletionStatus?.scheduledDeletionAt
    ? new Date(deletionStatus.scheduledDeletionAt).toDateString()
    : null;

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Text style={s.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* Pending deletion banner */}
        {!statusLoading && isPendingDeletion && (
          <View style={s.deletionBanner}>
            <Text style={s.deletionBannerTitle}>⚠️ Account Deletion Scheduled</Text>
            <Text style={s.deletionBannerText}>
              Your account will be permanently deleted on {scheduledDate}.
            </Text>
            <TouchableOpacity
              style={s.cancelDeletionBtn}
              onPress={handleCancelDeletion}
              disabled={actionLoading}
              activeOpacity={0.8}
            >
              {actionLoading
                ? <ActivityIndicator size="small" color={G.gold} />
                : <Text style={s.cancelDeletionTxt}>Cancel Deletion</Text>
              }
            </TouchableOpacity>
          </View>
        )}

        {/* Profile Section Label */}
        <Text style={s.sectionLabel}>PREFERENCES</Text>

        <View style={s.group}>
          {ITEMS.map((item, i) => (
            <TouchableOpacity
              key={i}
              style={[s.row, i < ITEMS.length - 1 && s.rowBorder]}
              onPress={item.onPress}
              activeOpacity={0.7}
            >
              <View style={s.iconWrap}>
                <Text style={{ fontSize: 18 }}>{item.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.rowLabel}>{item.label}</Text>
                <Text style={s.rowSub}>{item.sub}</Text>
              </View>
              <Text style={s.arrow}>›</Text>
            </TouchableOpacity>
          ))}
          <View style={{ height: 1, backgroundColor: G.borderAlt }} />
          {!isPendingDeletion && (
          <TouchableOpacity
            style={[s.row, { borderBottomWidth: 0 }]}
            onPress={handleDeleteAccount}
            activeOpacity={0.8}
            disabled={actionLoading}
          >
            <View style={[s.iconWrap, { backgroundColor: 'rgba(239,68,68,0.12)' }]}>
              <Text style={{ fontSize: 18 }}>🗑️</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.rowLabel}>Delete Account</Text>
              <Text style={s.rowSub}>Permanently delete your account</Text>
            </View>
            {actionLoading && <ActivityIndicator size="small" color={G.red} />}
          </TouchableOpacity>
        )}
        </View>

        {/* Logout + Delete */}
        <Text style={s.sectionLabel}>ACCOUNT</Text>

        <TouchableOpacity style={s.logoutRow} onPress={handleLogout} activeOpacity={0.8}>
          <View style={[s.iconWrap, { backgroundColor: 'rgba(239,68,68,0.12)' }]}>
            <Text style={{ fontSize: 18 }}>🚪</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.logoutLabel}>Logout</Text>
            <Text style={s.rowSub}>Sign out of your account</Text>
          </View>
        </TouchableOpacity>
        {/* Version */}
        <Text style={s.versionTxt}>Version 1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const makeStyles = (G) => StyleSheet.create({
  container:   { flex: 1, backgroundColor: G.bg },
  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: G.borderAlt },
  backBtn:     { width: 40, height: 40, justifyContent: 'center' },
  backIcon:    { fontSize: 20, color: G.gold },
  headerTitle: { fontSize: 18, fontWeight: '700', color: G.text },
  sectionLabel:{ fontSize: 10, fontWeight: '700', color: G.goldDim, letterSpacing: 1.5, marginLeft: 20, marginTop: 24, marginBottom: 8 },
  group:       { backgroundColor: G.bgCard, marginHorizontal: 16, borderRadius: 16, borderWidth: 1, borderColor: G.borderAlt, overflow: 'hidden' },
  row:         { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 14 },
  rowBorder:   { borderBottomWidth: 1, borderBottomColor: G.borderAlt },
  iconWrap:    { width: 38, height: 38, borderRadius: 10, backgroundColor: G.goldFaint, justifyContent: 'center', alignItems: 'center' },
  rowLabel:    { fontSize: 15, color: G.text, fontWeight: '600' },
  rowSub:      { fontSize: 11, color: G.textSub, marginTop: 1 },
  arrow:       { fontSize: 20, color: G.textSub },
  logoutRow:   { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, backgroundColor: G.bgCard, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: 'rgba(239,68,68,0.25)', gap: 14 },
  logoutLabel: { fontSize: 15, fontWeight: '700', color: G.red },
  versionTxt:  { textAlign: 'center', color: G.textSub, fontSize: 12, marginTop: 32 },
  deletionBanner:     { marginHorizontal: 16, marginTop: 16, backgroundColor: 'rgba(239,68,68,0.1)', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)', padding: 16 },
  deletionBannerTitle:{ fontSize: 14, fontWeight: '800', color: G.red, marginBottom: 4 },
  deletionBannerText: { fontSize: 12, color: G.textSub, lineHeight: 18, marginBottom: 12 },
  cancelDeletionBtn:  { alignSelf: 'flex-start', borderWidth: 1.5, borderColor: G.gold, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: G.goldFaint },
  cancelDeletionTxt:  { color: G.gold, fontWeight: '700', fontSize: 13 },
});