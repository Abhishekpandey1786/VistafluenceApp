import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar, Share, Alert,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../../context/Themecontext';
import { useAuth } from '../../context/AuthContext';

// ===== CONFIG =====
const APP_NAME = 'Vistafluence';
const BASE_LINK = 'https://yourapp.page.link/invite'; // replace with your real link

export default function InviteFriendsScreen({ navigation }) {
  const { G } = useTheme();
  const { user } = useAuth() || {};
  const s = makeStyles(G);

  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  const referralCode = useMemo(() => {
    const id = user?._id || user?.id;
    return id ? String(id).slice(-6).toUpperCase() : null;
  }, [user]);

  const inviteLink = referralCode ? `${BASE_LINK}?ref=${referralCode}` : BASE_LINK;
  const inviteMessage =
    `Join me on ${APP_NAME}, the platform where creators and brands collaborate!\n\n` +
    (referralCode ? `Use my referral code: ${referralCode}\n` : '') +
    `Download here: ${inviteLink}`;

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(inviteLink);
      setCopied(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      Alert.alert('Error', 'Could not copy the link.');
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({ message: inviteMessage, title: `Invite friends to ${APP_NAME}` });
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not open share options.');
    }
  };

  const STEPS = [
    { title: 'Send your invite', text: 'Share your link or referral code with friends.' },
    { title: 'Friends join', text: `They sign up on ${APP_NAME} using your invite.` },
    { title: 'Get rewarded', text: 'You both receive rewards once they complete their profile.' },
  ];

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={s.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={s.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Invite Friends</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
        {/* Hero */}
        <View style={s.hero}>
          <View style={s.heroIcon}>
            <Text style={{ fontSize: 40 }}>🎁</Text>
          </View>
          <Text style={s.heroTitle}>Invite friends, earn rewards</Text>
          <Text style={s.heroSub}>
            Share {APP_NAME} with your friends. When they join, you both get rewarded.
          </Text>
        </View>

        {/* Referral code */}
        {referralCode && (
          <View style={s.codeCard}>
            <Text style={s.cardLabel}>YOUR REFERRAL CODE</Text>
            <Text style={s.codeText}>{referralCode}</Text>
          </View>
        )}

        {/* Invite link */}
        <Text style={s.cardLabel}>YOUR INVITE LINK</Text>
        <View style={s.linkBox}>
          <Text style={s.linkText} numberOfLines={1}>{inviteLink}</Text>
          <TouchableOpacity style={[s.copyBtn, copied && s.copiedBtn]} onPress={handleCopy}>
            <Text style={[s.copyTxt, copied && { color: G.green }]}>
              {copied ? 'Copied' : 'Copy'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Share button */}
        <TouchableOpacity style={s.shareBtn} onPress={handleShare} activeOpacity={0.85}>
          <Text style={s.shareTxt}>Share Invite</Text>
        </TouchableOpacity>

        {/* How it works */}
        <Text style={[s.cardLabel, { marginTop: 32 }]}>HOW IT WORKS</Text>
        <View style={s.stepsCard}>
          {STEPS.map((item, i) => (
            <View key={item.title} style={s.stepRow}>
              <View style={s.stepNum}>
                <Text style={s.stepNumTxt}>{i + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.stepTitle}>{item.title}</Text>
                <Text style={s.stepText}>{item.text}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const makeStyles = (G) => StyleSheet.create({
  container:   { flex: 1, backgroundColor: G.bg },
  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: G.borderAlt },
  backBtn:     { width: 40, height: 40, justifyContent: 'center' },
  backIcon:    { fontSize: 22, color: G.gold },
  headerTitle: { fontSize: 18, fontWeight: '700', color: G.text },
  content:     { padding: 20, paddingBottom: 50 },

  hero:        { alignItems: 'center', paddingVertical: 24 },
  heroIcon:    { width: 88, height: 88, borderRadius: 44, backgroundColor: G.goldFaint, borderWidth: 1, borderColor: G.border, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  heroTitle:   { fontSize: 22, fontWeight: '800', color: G.text, textAlign: 'center', marginBottom: 8 },
  heroSub:     { fontSize: 14, color: G.textSub, textAlign: 'center', lineHeight: 21, paddingHorizontal: 12 },

  cardLabel:   { fontSize: 11, fontWeight: '700', color: G.goldDim, letterSpacing: 1.5, marginBottom: 10 },
  codeCard:    { backgroundColor: G.bgCard, borderRadius: 16, borderWidth: 1, borderColor: G.borderAlt, padding: 18, alignItems: 'center', marginBottom: 20 },
  codeText:    { fontSize: 28, fontWeight: '900', color: G.gold, letterSpacing: 6 },

  linkBox:     { backgroundColor: G.bgCard, borderRadius: 14, borderWidth: 1, borderColor: G.border, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, overflow: 'hidden' },
  linkText:    { flex: 1, color: G.textSub, fontSize: 13 },
  copyBtn:     { backgroundColor: G.goldFaint, paddingHorizontal: 20, paddingVertical: 15, borderLeftWidth: 1, borderLeftColor: G.border },
  copiedBtn:   { backgroundColor: 'rgba(34,197,94,0.12)' },
  copyTxt:     { color: G.gold, fontWeight: '700', fontSize: 13 },

  shareBtn:    { backgroundColor: G.gold, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 16 },
  shareTxt:    { color: G.bg, fontWeight: '800', fontSize: 16 },

  stepsCard:   { backgroundColor: G.bgCard, borderRadius: 16, borderWidth: 1, borderColor: G.borderAlt, padding: 18, gap: 18 },
  stepRow:     { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  stepNum:     { width: 30, height: 30, borderRadius: 15, backgroundColor: G.goldFaint, borderWidth: 1, borderColor: G.border, justifyContent: 'center', alignItems: 'center' },
  stepNumTxt:  { color: G.gold, fontWeight: '800', fontSize: 13 },
  stepTitle:   { color: G.text, fontSize: 14, fontWeight: '700', marginBottom: 2 },
  stepText:    { color: G.textSub, fontSize: 13, lineHeight: 19 },
});