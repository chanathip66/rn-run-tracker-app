import { useState } from "react";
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
import { useRouter } from "expo-router";
import { RUNS_BUCKET, RUNS_TABLE, supabase } from "../services/supabase";
import type { TimeOfDay, RunInsert } from "../types/runstype";
import { todayISO } from "../utils/date";

export default function Add() {
  const router = useRouter();
  const [location, setLocation] = useState("");
  const [distance, setDistance] = useState("");
  const [period, setPeriod] = useState<TimeOfDay>("morning");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageExt, setImageExt] = useState<string>("jpg");
  const [saving, setSaving] = useState(false);

  const pickImage = async () => {
    Alert.alert("เพิ่มรูปภาพ", "เลือกแหล่งรูปภาพ", [
      { text: "ยกเลิก", style: "cancel" },
      { text: "ถ่ายรูป", onPress: takePhoto },
      { text: "เลือกจากแกลเลอรี", onPress: openLibrary },
    ]);
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return Alert.alert("ต้องการสิทธิ์เข้าถึงกล้อง");
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
      base64: true,
    });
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
    }
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!imageBase64) return null;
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
    if (!imageUri) return Alert.alert("กรุณาเพิ่มรูปภาพสถานที่");

    setSaving(true);
    try {
      const image_url = await uploadImage();
      const payload: RunInsert = {
        location: location.trim(),
        distance: distNum,
        time_of_day: period,
        run_date: todayISO(),
        image_url,
      };
      const { error } = await supabase.from(RUNS_TABLE).insert(payload);
      if (error) throw error;
      Alert.alert("บันทึกสำเร็จ", "เพิ่มรายการวิ่งเรียบร้อยแล้ว", [
        { text: "ตกลง", onPress: () => router.replace("/run") },
      ]);
    } catch (e: any) {
      Alert.alert("บันทึกไม่สำเร็จ", e.message ?? String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Field label="สถานที่วิ่ง">
          <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder="เช่น สวนลุมพินี"
            style={styles.input}
            placeholderTextColor="#9ca3af"
          />
        </Field>

        <Field label="ระยะทาง (กิโลเมตร)">
          <TextInput
            value={distance}
            onChangeText={setDistance}
            placeholder="เช่น 5.2"
            keyboardType="decimal-pad"
            style={styles.input}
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

        <Field label="รูปภาพสถานที่">
          <Pressable style={styles.imagePicker} onPress={pickImage}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.image} />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Ionicons name="camera-outline" size={48} color="#9ca3af" />
                <Text style={styles.imagePlaceholderText}>กดเพื่อถ่ายภาพ</Text>
              </View>
            )}
          </Pressable>
        </Field>

        <Pressable
          style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          onPress={onSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>บันทึกข้อมูล</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 18 }}>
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
  container: { padding: 20, paddingBottom: 40 },
  label: { fontFamily: "Kanit_600SemiBold", fontSize: 15, color: "#374151", marginBottom: 8 },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: "Kanit_400Regular",
    fontSize: 15,
    color: "#111827",
  },
  pillRow: { flexDirection: "row", gap: 12 },
  pill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillActive: { backgroundColor: "#1E88E5", borderColor: "#1E88E5" },
  pillInactive: { backgroundColor: "#fff", borderColor: "#e5e7eb" },
  pillText: { fontFamily: "Kanit_600SemiBold", fontSize: 15 },
  imagePicker: {
    height: 180,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#fff",
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#cbd5e1",
  },
  image: { width: "100%", height: "100%" },
  imagePlaceholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  imagePlaceholderText: {
    fontFamily: "Kanit_400Regular",
    fontSize: 14,
    color: "#9ca3af",
    marginTop: 6,
  },
  saveBtn: {
    backgroundColor: "#1E88E5",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
  },
  saveBtnText: { color: "#fff", fontFamily: "Kanit_700Bold", fontSize: 17 },
});
