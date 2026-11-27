import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar, Linking, Alert,
} from 'react-native';
import { useTheme } from '../../context/Themecontext';

// ===== CONFIG =====
const APP_NAME     = 'Vistafluence';
const LAST_UPDATED = 'January 1, 2025';        // update this date
const LEGAL_EMAIL  = 'legal@vistafluence.com'; // replace

const TERMS = [
  {
    title: '1. Acceptance of Terms',
    content:
      `By using the ${APP_NAME} app, you agree to these Terms & Conditions. If you do not agree, please do not use the app. We may update these terms at any time, and your continued use of the app means you accept the changes.`,
  },
  {
    title: '2. Eligibility',
    content:
      'You must be at least 18 years old to use this app. If you are registering on behalf of a brand or organization, you must have the legal authority to represent it.',
  },
  {
    title: '3. Account Responsibility',
    content:
      'You are responsible for your account and password. Do not share your password with anyone. If you notice any suspicious activity, contact us immediately.',
  },
  {
    title: '4. Content Guidelines',
    content:
      'You may only post content that you own or have the rights to use. Hateful, abusive, misleading or illegal content is strictly prohibited. We reserve the right to remove such content.',
  },
  {
    title: '5. Collaboration Rules',
    content:
      `Any agreement between a brand and an influencer is made directly between them. ${APP_NAME} only provides the platform and is not responsible for disputes between third parties.`,
  },
  {
    title: '6. Payments & Fees',
    content:
      `Any platform fees will be clearly mentioned in the campaign details. Payments are made directly from brands to influencers. ${APP_NAME} is not liable for payment disputes, as these are a matter between the parties involved.`,
  },
  {
    title: '7. Privacy',
    content:
      'Your data is handled according to our Privacy Policy. We do not sell your data to third parties without your permission. By using the app, you agree to our data practices.',
  },
  {
    title: '8. Intellectual Property',
    content:
      `The ${APP_NAME} name, logo, design and code are our intellectual property. Creators keep the rights to their own content but grant the platform the right to display it.`,
  },
  {
    title: '9. Termination',
    content:
      'We may suspend or terminate any account that violates these Terms. You may also delete your account at any time by contacting support.',
  },
  {
    title: '10. Governing Law',
    content:
      'These Terms are governed by the laws of India. Any dispute will be subject to the jurisdiction of the courts in Delhi.',
  },
];

export default function TermsScreen({ navigation }) {
  const { G } = useTheme();
  const s = makeStyles(G);

  const emailLegal = async () => {
    try {
      await Linking.openURL(`mailto:${LEGAL_EMAIL}`);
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
        <Text style={s.headerTitle}>Terms & Conditions</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 50 }}>

        {/* Hero */}
        <View style={s.heroCard}>
          <Text style={{ fontSize: 36, marginBottom: 10 }}>📄</Text>
          <Text style={s.heroTitle}>Terms & Conditions</Text>
          <Text style={s.heroSub}>Last updated: {LAST_UPDATED}</Text>
          <Text style={s.heroDesc}>
            Please read these terms carefully. By using {APP_NAME}, you agree to all of them.
          </Text>
        </View>

        {/* Terms Sections */}
        {TERMS.map((section) => (
          <View key={section.title} style={s.termCard}>
            <Text style={s.termTitle}>{section.title}</Text>
            <Text style={s.termContent}>{section.content}</Text>
          </View>
        ))}

        {/* Contact Note */}
        <View style={s.noteCard}>
          <Text style={s.noteTitle}>📬 Have questions?</Text>
          <Text style={s.noteText}>
            If you have any questions about these terms, contact us at:
          </Text>
          <TouchableOpacity onPress={emailLegal} activeOpacity={0.7}>
            <Text style={s.noteLink}>{LEGAL_EMAIL}</Text>
          </TouchableOpacity>
        </View>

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
  heroCard:    { backgroundColor: G.bgCard, borderRadius: 20, borderWidth: 1, borderColor: G.borderAlt, padding: 24, alignItems: 'center', marginBottom: 16 },
  heroTitle:   { fontSize: 20, fontWeight: '900', color: G.gold },
  heroSub:     { fontSize: 11, color: G.textSub, marginTop: 4 },
  heroDesc:    { fontSize: 12, color: G.textSub, textAlign: 'center', lineHeight: 18, marginTop: 10 },
  termCard:    { backgroundColor: G.bgCard, borderRadius: 14, borderWidth: 1, borderColor: G.borderAlt, padding: 16, marginBottom: 10 },
  termTitle:   { fontSize: 13, fontWeight: '800', color: G.gold, marginBottom: 8 },
  termContent: { fontSize: 13, color: G.textSub, lineHeight: 21 },
  noteCard:    { backgroundColor: G.goldFaint, borderRadius: 14, borderWidth: 1, borderColor: G.border, padding: 18, marginTop: 6 },
  noteTitle:   { fontSize: 14, fontWeight: '700', color: G.gold, marginBottom: 8 },
  noteText:    { fontSize: 13, color: G.textSub, lineHeight: 20 },
  noteLink:    { fontSize: 14, color: G.gold, fontWeight: '700', marginTop: 6 },
});