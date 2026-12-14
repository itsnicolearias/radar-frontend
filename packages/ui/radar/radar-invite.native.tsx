import { Pressable, Share, StyleSheet, Text, View } from "react-native"
import { radarRegistrationUrl, useRadarInvite } from "@radar/features/radar/use-radar-invite"
import { DialogPresence, FeedbackDialog } from "../feedback/dialog.native"
import { radarInviteCopy as labels } from "./radar-invite-copy"

export function RadarInvite({ active, eventsRevision }: { active: boolean; eventsRevision: number }) {
  const invite = useRadarInvite(active, eventsRevision)

  async function share() {
    const result = await Share.share({
      title: labels.shareTitle,
      message: `${labels.shareMessage}\n${radarRegistrationUrl}`,
    })
    return result.action === Share.sharedAction
  }

  return (
    <DialogPresence>
      {invite.visible && (
        <FeedbackDialog onClose={() => void invite.dismiss()} overlayStyle={styles.overlay} panelStyle={styles.panel}>
          <Text accessibilityRole="header" style={styles.title}>{labels.title}</Text>
          <Text style={styles.body}>{labels.body}</Text>
          {invite.error && <Text accessibilityLiveRegion="polite" style={styles.error}>{labels.error}</Text>}
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" disabled={invite.busy} onPress={() => void invite.dismiss()} style={styles.cancel}>
              <Text style={styles.cancelText}>{labels.cancel}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={invite.busy} onPress={() => void invite.dismiss(share)} style={styles.invite}>
              <Text style={styles.inviteText}>{labels.invite}</Text>
            </Pressable>
          </View>
        </FeedbackDialog>
      )}
    </DialogPresence>
  )
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "#000C", alignItems: "center", justifyContent: "center", padding: 20 },
  panel: { backgroundColor: "#1A1A1A", borderColor: "#00FFB350", borderWidth: 1, borderRadius: 22, padding: 22, width: "100%", maxWidth: 360 },
  title: { fontSize: 18, fontWeight: "700", color: "#1DE3F2" },
  body: { color: "#F0F0F0", marginVertical: 14, lineHeight: 20 },
  error: { color: "#FF85AC", marginBottom: 10 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "flex-end" },
  cancel: { borderRadius: 22, borderColor: "#FFFFFF55", borderWidth: 1, paddingHorizontal: 16, justifyContent: "center", minHeight: 44 },
  invite: { borderRadius: 22, backgroundColor: "#00FFB3", paddingHorizontal: 16, justifyContent: "center", minHeight: 44 },
  cancelText: { color: "#FFF" },
  inviteText: { color: "#000", fontWeight: "700" },
})
