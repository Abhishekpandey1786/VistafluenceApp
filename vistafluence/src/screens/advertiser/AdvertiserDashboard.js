import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, ActivityIndicator,
  RefreshControl, Image, TouchableOpacity, StatusBar, Alert,
  StyleSheet, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../api/index";
import { useTheme } from "../../context/Themecontext";

const CampaignItem = React.memo(({ item, G, onDelete }) => {
  const s = makeStyles(G);

  const handleDeletePress = () => {
    if (!item.canDelete) {
      Alert.alert(
        "Not Allowed Yet",
        "You can delete this campaign only after 24 hours of posting it."
      );
      return;
    }

    Alert.alert(
      "Delete Campaign",
      `Are you sure you want to delete "${item.title}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => onDelete(item._id) },
      ]
    );
  };

  const likeCount = item.likesCount ?? item.likes?.length ?? 0;
  const commentCount = item.commentsCount ?? item.comments?.length ?? 0;
  const isLive = item.status?.toLowerCase() === "active" || item.status?.toLowerCase() === "live";

  return (
    <View style={s.card}>
      {/* ---- TOP ROW: thumbnail + title/status/category ---- */}
      <View style={s.topRow}>
        <Image
          source={{ uri: item.coverArt || "https://via.placeholder.com/600x300" }}
          style={s.thumb}
        />
        <View style={{ flex: 1 }}>
          <View style={s.titleRow}>
            <Text style={s.title} numberOfLines={2}>
              {item.title}
            </Text>
          </View>
          <View style={s.chipsRow}>
            <View style={[s.statusChip, { borderColor: isLive ? "#2ECC71" : G.borderAlt }]}>
              <View style={[s.statusDot, { backgroundColor: isLive ? "#2ECC71" : G.textSub }]} />
              <Text style={[s.statusChipText, { color: isLive ? "#2ECC71" : G.textSub }]}>
                {item.status?.toUpperCase()}
              </Text>
            </View>
            <Text style={s.categoryText}>{item.category?.toUpperCase()}</Text>
          </View>
          <Text style={s.description} numberOfLines={1}>
            {item.description || "No description provided."}
          </Text>
        </View>
      </View>

      {/* ---- STATS GRID: budget / likes / comments, scannable at a glance ---- */}
      <View style={s.statsGrid}>
        <View style={s.statCol}>
          <Text style={s.statValue}>₹{item.budget?.toLocaleString()}</Text>
          <Text style={s.statLabel}>Budget</Text>
        </View>
        <View style={s.statColDivider} />
        <View style={s.statCol}>
          <Text style={s.statValue}>❤️ {likeCount}</Text>
          <Text style={s.statLabel}>Likes</Text>
        </View>
        <View style={s.statColDivider} />
        <View style={s.statCol}>
          <Text style={s.statValue}>💬 {commentCount}</Text>
          <Text style={s.statLabel}>Comments</Text>
        </View>
      </View>

      {/* ---- ACTIONS: primary manage + secondary delete ---- */}
      <View style={s.actionsRow}>
        <TouchableOpacity style={s.manageBtn} activeOpacity={0.85}>
          <Text style={s.manageBtnText}>Manage Campaign</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleDeletePress}
          activeOpacity={0.7}
          style={[
            s.deleteBtn,
            { borderColor: item.canDelete ? "#E5484D" : G.borderAlt },
            !item.canDelete && { opacity: 0.4 },
          ]}
        >
          <Text style={{ fontSize: 15 }}>🗑</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

export default function AdvertiserDashboard() {
  const { G } = useTheme();
  const insets = useSafeAreaInsets();
  const s = makeStyles(G);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadCampaigns = async () => {
    try {
      setLoading(true);
      const res = await api.getMyCampaigns();
      if (res && res.success) setCampaigns(res.campaigns);
    } catch (err) {
      console.log("Dashboard Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadCampaigns(); }, []);

  const handleDelete = async (campaignId) => {
    try {
      const res = await api.deleteCampaign(campaignId);
      if (res && res.success) {
        setCampaigns((prev) => prev.filter((c) => c._id !== campaignId));
      } else {
        Alert.alert("Error", res?.message || "Could not delete campaign.");
      }
    } catch (err) {
      const msg = err?.response?.data?.message || "Something went wrong while deleting.";
      Alert.alert("Error", msg);
      console.log("Delete Campaign Error:", err);
    }
  };

  const renderItem = useCallback(
    ({ item }) => <CampaignItem item={item} G={G} onDelete={handleDelete} />,
    [G],
  );

  // Quick totals so the brand sees overall performance at a glance, not just per-card
  const totalLikes = campaigns.reduce((sum, c) => sum + (c.likesCount ?? c.likes?.length ?? 0), 0);
  const totalComments = campaigns.reduce((sum, c) => sum + (c.commentsCount ?? c.comments?.length ?? 0), 0);
  const totalBudget = campaigns.reduce((sum, c) => sum + (c.budget || 0), 0);

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" />

      <View style={[s.header, { marginTop: insets.top + 16 }]}>
        <Text style={s.headerEyebrow}>DASHBOARD</Text>
        <Text style={s.headerTitle}>
          ACTIVE <Text style={{ color: G.gold }}>CAMPAIGNS</Text>
        </Text>

        {!loading && campaigns.length > 0 && (
          <View style={s.summaryRow}>
            <View style={s.summaryCard}>
              <Text style={s.summaryValue}>{campaigns.length}</Text>
              <Text style={s.summaryLabel}>Campaigns</Text>
            </View>
            <View style={s.summaryCard}>
              <Text style={s.summaryValue}>₹{totalBudget.toLocaleString()}</Text>
              <Text style={s.summaryLabel}>Total Spend</Text>
            </View>
            <View style={s.summaryCard}>
              <Text style={s.summaryValue}>{totalLikes}</Text>
              <Text style={s.summaryLabel}>Total Likes</Text>
            </View>
            <View style={s.summaryCard}>
              <Text style={s.summaryValue}>{totalComments}</Text>
              <Text style={s.summaryLabel}>Comments</Text>
            </View>
          </View>
        )}
      </View>

      {loading ? (
        <ActivityIndicator size="small" color={G.gold} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={campaigns}
          keyExtractor={(item) => item._id}
          initialNumToRender={5}
          maxToRenderPerBatch={5}
          windowSize={5}
          removeClippedSubviews={true}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={loadCampaigns} tintColor={G.gold} />
          }
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 60 }}
          ListEmptyComponent={
            <View style={s.emptyState}>
              <Text style={s.emptyIcon}>📭</Text>
              <Text style={s.emptyTitle}>NO ACTIVE PROJECTS FOUND</Text>
              <Text style={s.emptySubtitle}>
                Campaigns you launch will show up here with live stats.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const makeStyles = (G) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: G.bg },

    header: { paddingHorizontal: 20, marginBottom: 22 },
    headerEyebrow: {
      color: G.gold,
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 2,
      marginBottom: 6,
    },
    headerTitle: {
      fontSize: 28,
      fontWeight: "900",
      color: G.text,
      letterSpacing: 0.3,
      marginBottom: 16,
    },

    // ---- SUMMARY STRIP (overall brand performance) ----
    summaryRow: { flexDirection: "row", gap: 10 },
    summaryCard: {
      flex: 1,
      backgroundColor: G.bgCard,
      borderWidth: 1,
      borderColor: G.borderAlt,
      borderRadius: 12,
      paddingVertical: 10,
      alignItems: "center",
    },
    summaryValue: { color: G.gold, fontSize: 14, fontWeight: "900" },
    summaryLabel: { color: G.textSub, fontSize: 9.5, marginTop: 3, letterSpacing: 0.3 },

    // ---- CARD (management-style row) ----
    card: {
      backgroundColor: G.bgCard,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: G.borderAlt,
      borderRadius: 14,
      padding: 14,
      ...Platform.select({
        ios: {
          shadowColor: "#000",
          shadowOpacity: 0.12,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 },
        },
        android: { elevation: 2 },
      }),
    },

    topRow: { flexDirection: "row", gap: 12 },
    thumb: {
      width: 68,
      height: 68,
      borderRadius: 12,
      backgroundColor: G.bgInput,
    },
    titleRow: { flexDirection: "row" },
    title: { color: G.text, fontSize: 15, fontWeight: "800", flex: 1 },

    chipsRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
    statusChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      borderWidth: 1,
    },
    statusDot: { width: 5, height: 5, borderRadius: 2.5 },
    statusChipText: { fontSize: 9, fontWeight: "900", letterSpacing: 0.5 },
    categoryText: { color: G.textSub, fontSize: 10.5, fontWeight: "700", letterSpacing: 0.5, flex: 1, },

    description: { color: G.textSub, fontSize: 11.5, marginTop: 6, lineHeight: 16, },

    // ---- STATS GRID ----
    statsGrid: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 14,
      paddingVertical: 12,
      backgroundColor: G.bgInput,
      borderRadius: 10,
    },
    statCol: { flex: 1, alignItems: "center" },
    statColDivider: { width: 1, height: 24, backgroundColor: G.borderAlt },
    statValue: { color: G.text, fontSize: 13, fontWeight: "800" },
    statLabel: { color: G.textSub, fontSize: 9.5, marginTop: 3, letterSpacing: 0.4 },
    actionsRow: { flexDirection: "row", gap: 10, marginTop: 12 },
    manageBtn: {
      flex: 1,
      backgroundColor: G.gold,
      paddingVertical: 11,
      borderRadius: 10,
      alignItems: "center",
    },
    manageBtnText: { color: G.black, fontWeight: "800", fontSize: 13 },
    deleteBtn: {
      width: 42,
      height: 42,
      borderRadius: 10,
      borderWidth: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      marginTop: 70,
      paddingHorizontal: 30,
    },
    emptyIcon: { fontSize: 34, marginBottom: 12 },
    emptyTitle: {
      color: G.textSub,
      textAlign: "center",
      letterSpacing: 1.5,
      fontWeight: "800",
      fontSize: 12.5,
    },
    emptySubtitle: {
      color: G.muted,
      textAlign: "center",
      fontSize: 12,
      marginTop: 8,
      lineHeight: 17,
    },
  });