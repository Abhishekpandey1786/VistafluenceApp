import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar, Linking, TextInput, Alert,
} from 'react-native';
import { useTheme } from '../../context/Themecontext';

// ===== CONFIG =====
const APP_NAME      = 'Vistafluence';
const SUPPORT_EMAIL = 'support@vistafluence.com'; // replace

const FAQS = [
  {
    q: "Why isn't my profile updating?",
    a: 'Check your internet connection. If the problem continues, restart the app or contact support.',
  },
  {
    q: 'How do I collaborate with a brand?',
    a: 'Go to the Campaigns page, find a campaign and tap "Apply". The brand will be notified and will review your application.',
  },
  {
    q: 'When will I get paid?',
    a: 'Payments are processed within 7-10 working days after a campaign is completed. Make sure your bank details are up to date in your profile.',
  },
  {
    q: 'Can I link multiple platforms?',
    a: 'Yes! Go to Edit Profile and link Instagram, YouTube, TikTok, Twitter, LinkedIn, Facebook and more.',
  },
  {
    q: 'How do I delete my account?',
    a: `To delete your account, email ${SUPPORT_EMAIL}. It will be processed within 24 hours.`,
  },
  {
    q: 'I forgot my password. What should I do?',
    a: 'Tap "Forgot password?" on the login screen. We will email you an OTP that you can use to reset your password.',
  },
  {
    q: 'The app is crashing. What should I do?',
    a: 'Force close the app and open it again. If the problem continues, check your phone storage or reinstall the app.',
  },
];

export default function HelpSupportScreen({ navigation }) {
  const { G } = useTheme();
  const [openFaq, setOpenFaq] = useState(null);
  const [message, setMessage] = useState('');
  const s = makeStyles(G);

  const sendEmail = async () => {
    const subject = encodeURIComponent(`${APP_NAME} Support Request`);
    const body = encodeURIComponent(message || 'Hi, I need help with...');
    try {
      await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`);
    } catch {
      Alert.alert('Error', 'Could not open your email app.');
    }
  };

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
        <Text style={s.headerTitle}>Help & Support</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingBottom: 50 }}
      >
        {/* Hero */}
        <View style={s.heroCard}>
          <Text style={{ fontSize: 40, marginBottom: 10 }}>🛟</Text>
          <Text style={s.heroTitle}>We're Here to Help</Text>
          <Text style={s.heroSub}>
            Having a problem? Check the FAQs below or contact us by email.
          </Text>
        </View>

        {/* Quick Contact */}
        <Text style={s.sectionLabel}>QUICK CONTACT</Text>
        <TouchableOpacity style={s.contactBtn} onPress={sendEmail} activeOpacity={0.8}>
          <Text style={{ fontSize: 20 }}>✉️</Text>
          <Text style={s.contactBtnTxt}>Email Us</Text>
        </TouchableOpacity>

        {/* FAQs */}
        <Text style={s.sectionLabel}>FREQUENTLY ASKED QUESTIONS</Text>
        <View style={s.faqCard}>
          {FAQS.map((faq, i) => (
            <View key={faq.q}>
              {i > 0 && <View style={{ height: 1, backgroundColor: G.borderAlt }} />}
              <TouchableOpacity
                style={s.faqHeader}
                onPress={() => setOpenFaq(openFaq === i ? null : i)}
                activeOpacity={0.7}
              >
                <Text style={s.faqQ}>{faq.q}</Text>
                <Text style={[s.faqArrow, openFaq === i && { transform: [{ rotate: '90deg' }] }]}>›</Text>
              </TouchableOpacity>
              {openFaq === i && (
                <View style={s.faqBody}>
                  <Text style={s.faqA}>{faq.a}</Text>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Message */}
        <Text style={s.sectionLabel}>SEND A MESSAGE</Text>
        <View style={s.messageCard}>
          <Text style={s.messageLabel}>Describe your problem</Text>
          <TextInput
            style={s.messageInput}
            value={message}
            onChangeText={setMessage}
            placeholder="Write your problem here..."
            placeholderTextColor={G.textSub}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
          <TouchableOpacity style={s.sendBtn} onPress={sendEmail} activeOpacity={0.8}>
            <Text style={s.sendBtnTxt}>✉️  Send Email</Text>
          </TouchableOpacity>
        </View>

        {/* Support Email */}
        <View style={s.emailNote}>
          <Text style={{ fontSize: 14 }}>📧</Text>
          <Text style={s.emailNoteText}>
            Email us at: <Text style={{ color: G.gold }}>{SUPPORT_EMAIL}</Text>
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const makeStyles = (G) => StyleSheet.create({
  container:     { flex: 1, backgroundColor: G.bg },
  header:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: G.borderAlt },
  backBtn:       { width: 40, height: 40, justifyContent: 'center' },
  backIcon:      { fontSize: 20, color: G.gold },
  headerTitle:   { fontSize: 18, fontWeight: '700', color: G.text },
  sectionLabel:  { fontSize: 10, fontWeight: '700', color: G.goldDim, letterSpacing: 1.5, marginBottom: 10, marginTop: 20 },
  heroCard:      { backgroundColor: G.bgCard, borderRadius: 20, borderWidth: 1, borderColor: G.borderAlt, padding: 26, alignItems: 'center', marginBottom: 8 },
  heroTitle:     { fontSize: 22, fontWeight: '900', color: G.gold, marginBottom: 6 },
  heroSub:       { fontSize: 13, color: G.textSub, textAlign: 'center', lineHeight: 20 },
  contactBtn:    { backgroundColor: G.bgCard, borderRadius: 14, borderWidth: 1.5, borderColor: G.gold, padding: 16, alignItems: 'center', justifyContent: 'center', gap: 8 },
  contactBtnTxt: { fontWeight: '700', fontSize: 14, color: G.gold },
  faqCard:       { backgroundColor: G.bgCard, borderRadius: 16, borderWidth: 1, borderColor: G.borderAlt, overflow: 'hidden' },
  faqHeader:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 15, gap: 10 },
  faqQ:          { flex: 1, fontSize: 13, color: G.text, fontWeight: '600', lineHeight: 20 },
  faqArrow:      { fontSize: 20, color: G.gold },
  faqBody:       { paddingHorizontal: 16, paddingBottom: 14 },
  faqA:          { fontSize: 13, color: G.textSub, lineHeight: 20 },
  messageCard:   { backgroundColor: G.bgCard, borderRadius: 16, borderWidth: 1, borderColor: G.borderAlt, padding: 16 },
  messageLabel:  { fontSize: 12, color: G.gold, fontWeight: '600', marginBottom: 10 },
  messageInput:  { backgroundColor: G.bgInput, borderRadius: 12, borderWidth: 1, borderColor: G.border, padding: 14, color: G.text, fontSize: 13, minHeight: 100 },
  sendBtn:       { backgroundColor: G.gold, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 12 },
  sendBtnTxt:    { color: G.bg, fontWeight: '800', fontSize: 14 },
  emailNote:     { flexDirection: 'row', gap: 10, backgroundColor: G.bgCard, borderRadius: 12, borderWidth: 1, borderColor: G.borderAlt, padding: 14, marginTop: 16, alignItems: 'center' },
  emailNoteText: { fontSize: 13, color: G.textSub },
});