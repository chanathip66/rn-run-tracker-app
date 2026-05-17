import { useEffect } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

export default function Index() {
  const router = useRouter();

  useEffect(() => {
    const t = setTimeout(() => {
      router.replace("/run");
    }, 1800);
    return () => clearTimeout(t);
  }, [router]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Image
          source={require("../assets/images/runlogo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.title}>Run Tracker</Text>
        <Text style={styles.subtitle}>วิ่งเพื่อสุขภาพ</Text>
        <ActivityIndicator size="large" color="#1E88E5" style={styles.loader} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  logo: { width: 240, height: 240, marginBottom: 24 },
  title: { fontFamily: "Kanit_700Bold", fontSize: 36, color: "#3f2a1d" },
  subtitle: { fontFamily: "Kanit_400Regular", fontSize: 20, color: "#9ca3af", marginTop: 4 },
  loader: { marginTop: 36 },
});
