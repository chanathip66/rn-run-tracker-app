import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link, useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { RUNS_TABLE, supabase } from "../services/supabase";
import type { Run } from "../types/runstype";
import { formatThaiDate } from "../utils/date";

export default function Run() {
  const router = useRouter();
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const { data, error } = await supabase
      .from(RUNS_TABLE)
      .select("*")
      .order("run_date", { ascending: false });
    if (error) setError(error.message);
    else setRuns((data ?? []) as Run[]);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load])
  );

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const renderItem = ({ item }: { item: Run }) => (
    <Pressable style={styles.card} onPress={() => router.push(`/${item.id}`)}>
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, styles.thumbPlaceholder]}>
          <Ionicons name="image-outline" size={28} color="#9ca3af" />
        </View>
      )}
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>{item.location}</Text>
        <Text style={styles.cardDate}>{formatThaiDate(item.run_date)}</Text>
        <Text style={styles.cardDistance}>{item.distance.toFixed(1)} km</Text>
      </View>
      <Ionicons name="chevron-forward" size={22} color="#1E88E5" />
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <View style={styles.heroWrap}>
        <Image
          source={require("../assets/images/runlogo.png")}
          style={styles.hero}
          resizeMode="contain"
        />
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1E88E5" />
        </View>
      ) : (
        <FlatList
          data={runs}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={runs.length === 0 ? styles.emptyWrap : styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1E88E5" />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="walk-outline" size={64} color="#cbd5e1" />
              <Text style={styles.emptyTitle}>ยังไม่มีรายการวิ่ง</Text>
              <Text style={styles.emptySubtitle}>กดปุ่ม + เพื่อเพิ่มรายการแรก</Text>
            </View>
          }
        />
      )}

      <Link href="/add" asChild>
        <Pressable style={styles.fab}>
          <Ionicons name="add" size={32} color="#fff" />
        </Pressable>
      </Link>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f5f7fa" },
  heroWrap: { alignItems: "center", paddingVertical: 12, backgroundColor: "#f5f7fa" },
  hero: { width: 140, height: 140 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  listContent: { paddingHorizontal: 16, paddingBottom: 100, gap: 12 },
  emptyWrap: { flexGrow: 1, justifyContent: "center" },
  empty: { alignItems: "center", padding: 32 },
  emptyTitle: { fontFamily: "Kanit_600SemiBold", fontSize: 18, color: "#374151", marginTop: 12 },
  emptySubtitle: { fontFamily: "Kanit_400Regular", fontSize: 14, color: "#6b7280", marginTop: 4 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 12,
    gap: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  thumb: { width: 64, height: 64, borderRadius: 12, backgroundColor: "#e5e7eb" },
  thumbPlaceholder: { alignItems: "center", justifyContent: "center" },
  cardBody: { flex: 1 },
  cardTitle: { fontFamily: "Kanit_600SemiBold", fontSize: 16, color: "#111827" },
  cardDate: { fontFamily: "Kanit_400Regular", fontSize: 13, color: "#6b7280", marginTop: 2 },
  cardDistance: { fontFamily: "Kanit_700Bold", fontSize: 15, color: "#1E88E5", marginTop: 4 },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#1E88E5",
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  errorBox: { padding: 12, backgroundColor: "#fee2e2", margin: 16, borderRadius: 8 },
  errorText: { color: "#991b1b", fontFamily: "Kanit_400Regular" },
});
