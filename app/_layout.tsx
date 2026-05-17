import { Stack } from "expo-router";
import { useFonts, Kanit_400Regular, Kanit_600SemiBold, Kanit_700Bold } from "@expo-google-fonts/kanit";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Kanit_400Regular,
    Kanit_600SemiBold,
    Kanit_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#1E88E5" },
          headerTintColor: "#fff",
          headerTitleStyle: { fontFamily: "Kanit_700Bold", fontSize: 20 },
          headerBackTitle: "",
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: "#f5f7fa" },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="run" options={{ title: "Run Tracker V.1.0.0", headerBackVisible: false }} />
        <Stack.Screen name="add" options={{ title: "เพิ่มรายการวิ่ง" }} />
        <Stack.Screen name="[id]" options={{ title: "รายละเอียดการวิ่ง" }} />
      </Stack>
    </>
  );
}
