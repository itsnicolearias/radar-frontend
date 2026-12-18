"use client"

import { useEffect, useState } from "react"
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native"
import { useRouter, useLocalSearchParams } from "expo-router"
import { useAuthStore, useConnectionStore, useRadarStore } from "@radar/features"
import { connectionService, profileViewService } from "@radar/api"
import { useFriendRemoval } from "@radar/features/connection/use-friend-removal"
import { IRadarUser } from "@radar/types"
import { Clock, Heart, HeartOff } from "lucide-react-native"
import { formatDistance } from "../../../../lib/utils/format-distance"

import { RequestButton } from "@radar/ui/signals/private-actions"
import { interestLabel } from "@radar/features/auth/interests"
import { proximityLabel } from "@radar/features/radar/proximity"
import { guarded } from "../../components/guard"
export default guarded(UserProfileScreen)
function UserProfileScreen() {
  const router = useRouter()
  const { userId } = useLocalSearchParams<{ userId: string }>()

  const { getLocalConnectionState, setLocalConnectionState, myPendingRequests } = useConnectionStore()
  const [profileData, setProfileData] = useState<IRadarUser | null>(null)
  const { connected: isConnected, removing, removalFailed, removeFriend } = useFriendRemoval(userId)
  const { user } = useAuthStore()
  const { nearbyUsers } = useRadarStore()
  const localState = getLocalConnectionState(userId)

  const isPending = localState === "pending" || myPendingRequests.some((c) => c.receiverId === userId)

  useEffect(() => {
    const registerView = async () => {
      if (user && userId !== user.userId) {
        try {
          await profileViewService.registerProfileView(userId)
        } catch (error) {
          console.error("[v0] Error registering profile view:", error)
        }
      }
    }

    const findUser = () => {
      const user = nearbyUsers.find((u) => u.userId === userId)
      if (user) {
        setProfileData(user)
      }
    }

    registerView()
    findUser()
  }, [userId, user, nearbyUsers])

  const en = (
    useAuthStore((s) => s.profile?.language) ?? Intl.DateTimeFormat().resolvedOptions().locale
  ).startsWith("en")
  if (!profileData) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    )
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{en ? "Profile" : "Perfil"}</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.distanceBadge}>
          <Text style={styles.distanceText}>{proximityLabel(profileData, en)}</Text>
        </View>

        <Text style={styles.name}>
          {profileData.Profile?.showAge === true && profileData.Profile.age != null
            ? `${profileData.displayName}, ${profileData.Profile.age}`
            : profileData.displayName}
        </Text>
        <Text style={styles.location}>
          {profileData.Profile.showLocation && profileData.Profile?.province && profileData.Profile.country
            ? `${profileData.Profile?.province}, ${profileData.Profile?.country}`
            : "Cerca"}{" "}
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{en ? "Interests" : "Intereses"}</Text>
          <View style={styles.interests}>
            {profileData.Profile.interests?.map((interest, index) => (
              <View key={index} style={styles.interestPill}>
                <Text style={styles.interestText}>{interestLabel(interest, en)}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{en ? "About me" : "Sobre mí"}</Text>
          <Text style={styles.bio}>{profileData.Profile.bio}</Text>
        </View>

        <View style={styles.actions}>
          {!isConnected && <RequestButton id={userId} pending={isPending} en={en} />}
          {user && userId !== user.userId && (
            <TouchableOpacity style={styles.messageButton} onPress={() => router.push(`/chats/${userId}`)}>
              <Text style={styles.messageText}>{en ? "💬 Send message" : "💬 Enviar mensaje"}</Text>
            </TouchableOpacity>
          )}
          {isConnected && (
            <TouchableOpacity
              style={styles.connectButton}
              onPress={removeFriend}
              disabled={removing}
              accessibilityLabel="Eliminar amigo"
            >
              <HeartOff color="#FF005C" size={20} />
            </TouchableOpacity>
          )}
        </View>
        {removalFailed && (
          <Text accessibilityRole="alert" style={{ color: "#FF90BB" }}>
            No se pudo eliminar al amigo. Volvé a intentarlo.
          </Text>
        )}
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 255, 179, 0.2)",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  backText: {
    color: "#FFFFFF",
    fontSize: 24,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  card: {
    backgroundColor: "#0a0e27",
    borderRadius: 24,
    padding: 24,
    margin: 24,
    borderWidth: 1,
    borderColor: "rgba(0, 255, 179, 0.2)",
  },
  distanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "rgba(0, 255, 179, 0.1)",
  },
  distanceText: {
    color: "#00FFB3",
    fontSize: 14,
  },
  name: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 8,
  },
  location: {
    fontSize: 14,
    color: "#C5C5C5",
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: 12,
  },
  interests: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  interestPill: {
    backgroundColor: "rgba(0, 255, 179, 0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(0, 255, 179, 0.4)",
  },
  interestText: {
    color: "#00FFB3",
    fontSize: 14,
    fontWeight: "500",
  },
  bio: {
    fontSize: 14,
    color: "#C5C5C5",
    lineHeight: 20,
  },
  actions: {
    gap: 12,
  },
  connectButton: {
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#00FFB3",
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: "center",
  },
  connectText: {
    color: "#00FFB3",
    fontSize: 16,
    fontWeight: "600",
  },
  messageButton: {
    backgroundColor: "#00FFB3",
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: "center",
  },
  messageText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "600",
  },
  loadingText: {
    color: "#FFFFFF",
    textAlign: "center",
    marginTop: 100,
  },
  pendingButton: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 28,
    backgroundColor: "rgba(234, 179, 8, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.4)",
    marginBottom: 40,
  },
  pendingButtonText: {
    color: "#EAB308",
    fontWeight: "600",
    fontSize: 16,
  },
})
