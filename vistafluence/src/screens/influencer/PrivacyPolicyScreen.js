import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar,
} from 'react-native';
import { useTheme } from '../../context/Themecontext';

export default function PrivacyPolicyScreen({ navigation }) {
  const { G } = useTheme();
  const s = makeStyles(G);

  const SECTIONS = [
    {
      title: '1. Information We Collect',
      body:
        'When you create a Vistafluence account, we may collect information you provide directly, such as your name, email address, phone number, and profile details. We also automatically collect technical information, including device type, operating system, app usage data, and log information, to help us improve Vistafluence.',
    },
    {
      title: '2. How We Use Your Information',
      body:
        'Vistafluence uses your information to operate, maintain, and improve the app; to personalize your experience; to communicate with you about updates, offers, or support requests; and to ensure the security and integrity of our services.',
    },
    {
      title: '3. Sharing of Information',
      body:
        'Vistafluence does not sell your personal information. We may share information with trusted third-party service providers who help us operate the app (such as hosting or analytics providers), when required by law, or to protect the rights, property, or safety of Vistafluence, our users, and the public.',
    },
    {
      title: '4. Data Storage & Security',
      body:
        'We take reasonable technical and organizational measures to protect your information from unauthorized access, alteration, disclosure, or destruction. However, no method of transmission or storage is completely secure, and we cannot guarantee absolute security.',
    },
    {
      title: '5. Your Choices & Rights',
      body:
        'You may access, update, or delete your Vistafluence account information at any time from within the app. You may also opt out of promotional communications. Depending on your location, you may have additional rights under applicable data protection laws.',
    },
    {
      title: '6. Children\u2019s Privacy',
      body:
        'Vistafluence is not intended for children under the age of 13 (or the applicable age in your region). We do not knowingly collect personal information from children. If you believe a child has provided us with personal information, please contact us so we can remove it.',
    },
    {
      title: '7. Cookies & Tracking',
      body:
        'Vistafluence may use cookies, SDKs, or similar tracking technologies to enhance app functionality, remember preferences, and analyze usage patterns to improve our services.',
    },
    {
      title: '8. Third-Party Links',
      body:
        'Vistafluence may contain links to third-party websites or services. We are not responsible for the privacy practices or content of those third parties. We encourage you to review their privacy policies.',
    },
    {
      title: '9. User Responsibilities',
      body:
        'You agree to provide accurate information, keep your account credentials confidential, and use Vistafluence only for lawful purposes. You are responsible for all activity that takes place under your account.',
    },
    {
      title: '10. User Content',
      body:
        'You retain ownership of the content you post on Vistafluence. By posting, you grant Vistafluence a non-exclusive, worldwide licence to display and distribute that content within the app for the purpose of operating our services. You must not post content that is unlawful, misleading, abusive, or infringes the rights of others.',
    },
    {
      title: '11. Prohibited Activities',
      body:
        'You may not misuse Vistafluence, including by attempting unauthorized access, spreading malware, scraping data, impersonating others, or engaging in fraudulent or harmful activity. Violations may result in suspension or termination of your account.',
    },
    {
      title: '12. Account Termination',
      body:
        'You may delete your account at any time. Vistafluence may suspend or terminate accounts that violate these policies or applicable law. Some information may be retained where required for legal, security, or accounting purposes.',
    },
    {
      title: '13. Limitation of Liability',
      body:
        'Vistafluence is provided on an "as is" and "as available" basis. To the extent permitted by law, Vistafluence is not liable for any indirect, incidental, or consequential damages arising from your use of the app.',
    },
    {
      title: '14. Changes to This Policy',
      body:
        'Vistafluence may update this Privacy Policy and these policies from time to time. Any changes will be posted within the app along with the updated effective date. Continued use of the app after changes constitutes acceptance of the revised policy.',
    },
    {
      title: '15. Contact Us',
      body:
        'If you have any questions or concerns about this Privacy Policy or how your information is handled, please reach out to the Vistafluence team through the Help & Support section of the app.',
    },
  ];

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Text style={s.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Privacy Policy</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={s.introCard}>
          <Text style={{ fontSize: 22 }}>🔒</Text>
          <Text style={s.introTitle}>Your privacy matters to Vistafluence</Text>
          <Text style={s.introSub}>
            This policy explains how Vistafluence collects, uses, and protects your information, and the rules that apply when you use our app.
          </Text>
          <Text style={s.effectiveDate}>Last updated: September 7, 2026</Text>
        </View>

        {SECTIONS.map((section, i) => (
          <View key={i} style={s.sectionCard}>
            <Text style={s.sectionTitle}>{section.title}</Text>
            <Text style={s.sectionBody}>{section.body}</Text>
          </View>
        ))}

        <Text style={s.footerTxt}>
          By using Vistafluence, you acknowledge that you have read and understood this Privacy Policy.
        </Text>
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
  introCard:     { backgroundColor: G.bgCard, marginHorizontal: 16, marginTop: 20, borderRadius: 16, borderWidth: 1, borderColor: G.borderAlt, padding: 18, alignItems: 'center' },
  introTitle:    { fontSize: 16, fontWeight: '700', color: G.text, marginTop: 8 },
  introSub:      { fontSize: 12, color: G.textSub, textAlign: 'center', marginTop: 6, lineHeight: 18 },
  effectiveDate: { fontSize: 11, color: G.goldDim, marginTop: 10, fontWeight: '600' },
  sectionCard:   { marginHorizontal: 16, marginTop: 16, backgroundColor: G.bgCard, borderRadius: 14, borderWidth: 1, borderColor: G.borderAlt, padding: 16 },
  sectionTitle:  { fontSize: 14, fontWeight: '700', color: G.text, marginBottom: 6 },
  sectionBody:   { fontSize: 12.5, color: G.textSub, lineHeight: 19 },
  footerTxt:     { textAlign: 'center', color: G.textSub, fontSize: 11, marginTop: 24, marginHorizontal: 24, lineHeight: 17 },
});