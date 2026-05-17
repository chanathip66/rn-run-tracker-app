import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { decode } from "base64-arraybuffer";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { RUNS_BUCKET, RUNS_TABLE, supabase } from "../services/supabase";
import type { TimeOfDay, Run } from "../types/runstype";
import { formatThaiDate } from "../utils/date";

export default function RunDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [run, setRun] = useState<Run | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [location, setLocation] = useState("");
  const [distance, setDistance] = useState("");
  const [period, setPeriod] = useState<TimeOfDay>("morning");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageExt, setImageExt] = useState<string>("jpg");
  const [imageDirty, setImageDirty] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    const { data, error } = await supabase
      .from(RUNS_TABLE)
      .select("*")
      .eq("id", id)
      .single();
    if (error) {
      Alert.alert("โหลดไม่สำเร็จ", error.message);
    } else {
      const r = data as Run;
      setRun(r);
      setLocation(r.location);
      setDistance(String(r.distance));
      setPeriod(r.time_of_day);
      setImageUri(r.image_url);
      setImageDirty(false);
    }
    setLoading(false);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const pickImage = async () => {
    Alert.alert("เปลี่ยนรูปภาพ", "เลือกแหล่งรูปภาพ", [
      { text: "ยกเลิก", style: "cancel" },
      { text: "ถ่ายรูป", onPress: takePhoto },
      { text: "เลือกจากแกลเลอรี", onPress: openLibrary },
    ]);
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return Alert.alert("ต้องการสิทธิ์เข้าถึงกล้อง");
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7, base64: true });
    handleResult(result);
  };

  const openLibrary = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert("ต้องการสิทธิ์เข้าถึงรูปภาพ");
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
      base64: true,
    });
    handleResult(result);
  };

  const handleResult = (result: ImagePicker.ImagePickerResult) => {
    if (!result.canceled && result.assets[0]) {
      const a = result.assets[0];
      setImageUri(a.uri);
      setImageBase64(a.base64 ?? null);
      const ext = a.uri.split(".").pop()?.toLowerCase() ?? "jpg";
      setImageExt(ext);
      setImageDirty(true);
    }
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!imageDirty || !imageBase64) return run?.image_url ?? null;
    const filename = `run_${Date.now()}.${imageExt}`;
    const { error } = await supabase.storage
      .from(RUNS_BUCKET)
      .upload(filename, decode(imageBase64), {
        contentType: `image/${imageExt === "jpg" ? "jpeg" : imageExt}`,
        upsert: false,
      });
    if (error) throw error;
    const { data } = supabase.storage.from(RUNS_BUCKET).getPublicUrl(filename);
    return data.publicUrl;
  };

  const onSave = async () => {
    if (!location.trim()) return Alert.alert("กรุณากรอกสถานที่วิ่ง");
    const distNum = parseFloat(distance);
    if (isNaN(distNum) || distNum <= 0) return Alert.alert("ระยะทางไม่ถูกต้อง");

    setSaving(true);
    try {
      const image_url = await uploadImage();
      const { error } = await supabase
        .from(RUNS_TABLE)
        .update({
          location: location.trim(),
          distance: distNum,
          time_of_day: period,
          image_url,
        })
        .eq("id", id);
      if (error) throw error;
      Alert.alert("บันทึกแล้ว", "อัปเดตข้อมูลเรียบร้อย");
      load();
    } catch (e: any) {
      Alert.alert("บันทึกไม่สำเร็จ", e.message ?? String(e));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = () => {
    Alert.alert("ลบรายการนี้?", "การกระทำนี้ไม่สามารถย้อนกลับได้", [
      { text: "ยกเลิก", style: "cancel" },
      {
        text: "ลบ",
        style: "destructive",
        onPress: async () => {
          setDeleting(true);
          const { error } = await supabase.from(RUNS_TABLE).delete().eq("id", id);
          setDeleting(false);
          if (error) Alert.alert("ลบไม่สำเร็จ", error.message);
          else router.back();
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1E88E5" />
      </View>
    );
  }

  if (!run) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>ไม่พบข้อมูล</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <Pressable onPress={pickImage} style={styles.heroWrap}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.hero} />
          ) : (
            <View style={[styles.hero, styles.heroPlaceholder]}>
              <Ionicons name="camera-outline" size={48} color="#9ca3af" />
              <Text style={styles.imagePlaceholderText}>กดเพื่อเพิ่มรูป</Text>
            </View>
          )}
          <View style={styles.heroEdit}>
            <Ionicons name="camera" size={16} color="#fff" />
          </View>
        </Pressable>

        <View style={styles.card}>
          <Text style={styles.dateText}>{formatThaiDate(run.run_date)}</Text>

          <Field label="สถานที่">
            <TextInput
              value={location}
              onChangeText={setLocation}
              style={styles.input}
              placeholder="สถานที่วิ่ง"
              placeholderTextColor="#9ca3af"
            />
          </Field>

          <Field label="ระยะทาง (กม.)">
            <TextInput
              value={distance}
              onChangeText={setDistance}
              keyboardType="decimal-pad"
              style={styles.input}
              placeholder="0.0"
              placeholderTextColor="#9ca3af"
            />
          </Field>

          <Field label="ช่วงเวลา">
            <View style={styles.pillRow}>
              <PeriodPill
                label="เช้า"
                icon="sunny-outline"
                active={period === "morning"}
                activeColor="#1E88E5"
                onPress={() => setPeriod("morning")}
              />
              <PeriodPill
                label="เย็น"
                icon="moon-outline"
                active={period === "evening"}
                activeColor="#F97316"
                onPress={() => setPeriod("evening")}
              />
            </View>
          </Field>

          <Pressable
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
            onPress={onSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveBtnText}>บันทึกการแก้ไข</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.deleteBtn}
            onPress={onDelete}
            disabled={deleting}
          >
            {deleting ? (
              <ActivityIndicator color="#dc2626" />
            ) : (
              <>
                <Ionicons name="trash-outline" size={18} color="#dc2626" />
                <Text style={styles.deleteBtnText}>ลบรายการนี้</Text>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function PeriodPill({
  label,
  icon,
  active,
  activeColor,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  activeColor: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.pill,
        active
          ? { backgroundColor: activeColor, borderColor: activeColor }
          : styles.pillInactive,
      ]}
    >
      <Ionicons name={icon} size={18} color={active ? "#fff" : "#6b7280"} />
      <Text style={[styles.pillText, active ? { color: "#fff" } : { color: "#6b7280" }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#f5f7fa" },
  notFound: { fontFamily: "Kanit_600SemiBold", color: "#6b7280" },
  heroWrap: { width: "100%", height: 240, backgroundColor: "#e5e7eb" },
  hero: { width: "100%", height: "100%" },
  heroPlaceholder: { alignItems: "center", justifyContent: "center" },
  heroEdit: {
    position: "absolute",
    right: 16,
    bottom: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  imagePlaceholderText: {
    fontFamily: "Kanit_400Regular",
    fontSize: 14,
    color: "#9ca3af",
    marginTop: 6,
  },
  card: {
    backgroundColor: "#fff",
    marginTop: -20,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 18,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  dateText: {
    fontFamily: "Kanit_400Regular",
    fontSize: 13,
    color: "#6b7280",
    marginBottom: 12,
  },
  label: { fontFamily: "Kanit_600SemiBold", fontSize: 14, color: "#374151", marginBottom: 6 },
  input: {
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: "Kanit_400Regular",
    fontSize: 15,
    color: "#111827",
  },
  pillRow: { flexDirection: "row", gap: 10 },
  pill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillActive: { backgroundColor: "#1E88E5", borderColor: "#1E88E5" },
  pillInactive: { backgroundColor: "#fff", borderColor: "#e5e7eb" },
  pillText: { fontFamily: "Kanit_600SemiBold", fontSize: 14 },
  saveBtn: {
    backgroundColor: "#1E88E5",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 6,
  },
  saveBtnText: { color: "#fff", fontFamily: "Kanit_700Bold", fontSize: 16 },
  deleteBtn: {
    flexDirection: "row",
    gap: 6,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  deleteBtnText: { color: "#dc2626", fontFamily: "Kanit_600SemiBold", fontSize: 15 },
});
