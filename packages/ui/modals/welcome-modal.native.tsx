import { FeedbackDialog } from "../feedback/dialog.native"
import type React from "react"
import { useEffect, useRef } from "react"
import { useWelcomeNickname } from "@radar/features/auth/use-welcome-nickname"
import { View, Text, TouchableOpacity, StyleSheet, TextInput, ScrollView, Linking, useWindowDimensions } from "react-native"
import { X, Mail, User, Sparkles } from "lucide-react-native"
import { LinearGradient } from "expo-linear-gradient"

interface WelcomeModalNativeProps {
  isOpen: boolean
  onClose: () => void
  emailVerificationRequired: boolean
  emailPending: boolean
  onResend: () => void
  isResending: boolean
  resendMessage?: string
}

export const WelcomeModalNative: React.FC<WelcomeModalNativeProps> = ({
  isOpen,
  onClose,
  emailVerificationRequired,
  emailPending,
  onResend,
  isResending,
  resendMessage,
}) => {
  const form = useWelcomeNickname("es", onClose)
  const input = useRef<TextInput>(null)
  const compact = useWindowDimensions().width <= 370
  useEffect(() => {
    if (form.fieldError && !form.busy) input.current?.focus()
  }, [form.fieldError, form.busy])

  if (!isOpen) return null

  return (
    <FeedbackDialog onClose={form.close} overlayStyle={styles.overlay} panelStyle={styles.modal} dismissOnBackdrop>
      <LinearGradient colors={["#0A0E12", "#0F2B33"]} style={styles.gradient}>
        <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
          contentContainerStyle={compact ? styles.compact : styles.padding}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={form.copy.close} onPress={form.close} style={styles.closeButton}>
              <X color="#FFFFFF" size={24} />
            </TouchableOpacity>

            <View style={styles.content}>
              <LinearGradient colors={["#00FFB3", "#1DE3F2"]} style={[styles.iconContainer, compact && styles.smallIcon]}>
                <Sparkles color="#000000" size={40} />
              </LinearGradient>

              <Text style={[styles.title, compact && { fontSize: 20 }]}>Bienvenido a RADAR</Text>

              <View style={styles.stepsContainer}>
                {emailPending && (
                  <View style={styles.stepCard}>
                    <View style={styles.stepIcon}>
                      <Mail color="#00FFB3" size={20} />
                    </View>
                    <View style={styles.stepText}>
                      <Text style={styles.stepTitle}>Confirma tu email</Text>
                      <Text style={styles.stepDescription}>
                        {emailVerificationRequired
                          ? "Confirma tu correo para aparecer en el radar. Encontrarás el enlace en tu bandeja de entrada."
                          : "Puedes usar el radar mientras tu correo está pendiente. Para confirmarlo, abre el enlace de tu bandeja de entrada."}
                      </Text>
                      <TouchableOpacity accessibilityRole="button" disabled={isResending} onPress={onResend}>
                        <Text style={[styles.resendText, isResending && styles.resendDisabled]}>
                          Reenviar correo de verificación
                        </Text>
                      </TouchableOpacity>
                      {resendMessage && (
                        <Text accessibilityLiveRegion="polite" accessibilityRole="alert" style={styles.resendMessage}>
                          {resendMessage}
                        </Text>
                      )}
                    </View>
                  </View>
                )}

                {form.enabled ? (
                  <View style={styles.nicknameCard}>
                    <View style={styles.nicknameHeader}>
                      <View style={styles.nicknameIcon}>
                        <User color="#00FFB3" size={18} />
                      </View>
                      <Text style={styles.stepTitle}>{form.copy.title}</Text>
                    </View>
                    <Text style={styles.stepDescription}>{form.copy.description}</Text>
                    <TextInput ref={input} style={styles.input} accessibilityLabel={form.copy.title}
                      accessibilityHint={form.copy.description} value={form.value} onChangeText={form.change}
                      editable={!form.saved && !form.busy} autoCapitalize="none" autoCorrect={false}
                      autoComplete="off" returnKeyType="done" submitBehavior="blurAndSubmit" />
                    {form.error && (
                      <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.error}>
                        {form.error}
                      </Text>
                    )}
                    <Text style={styles.notice}>{form.eligible ? form.copy.notice : form.status}</Text>
                    {form.eligible && (
                      <TouchableOpacity accessibilityRole="link" hitSlop={8}
                        onPress={() => void Linking.openURL("https://use-radar.vercel.app/es/privacy-policy")}>
                        <Text style={styles.privacy}>{form.copy.privacy}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : form.needsName && (
                  <View style={styles.stepCard}>
                    <View style={styles.stepIcon}>
                      <User color="#00FFB3" size={20} />
                    </View>
                    <View style={styles.stepText}>
                      <Text style={styles.stepTitle}>Elige tu apodo</Text>
                      <Text style={styles.stepDescription}>
                        Ve a tu perfil y configura el nombre visible que verán otros usuarios
                      </Text>
                    </View>
                  </View>
                )}
              </View>

              <TouchableOpacity accessibilityRole="button" disabled={form.busy}
                accessibilityState={{ busy: form.busy, disabled: form.busy }}
                onPress={() => void form.submit(form.eligible)} style={[styles.button, form.busy && styles.resendDisabled]}>
                <LinearGradient
                  colors={["#00FFB3", "#1DE3F2"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.buttonGradient}
                >
                  <Text style={[styles.buttonText, compact && { fontSize: 14 }]}>
                    {form.enabled ? (form.eligible ? form.primary : form.secondary) : "Continuar al radar"}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
              {form.eligible && (
                <TouchableOpacity accessibilityRole="button" disabled={form.busy}
                  onPress={() => void form.submit(false)} style={[styles.secondary, form.busy && styles.resendDisabled]}>
                  <Text style={styles.secondaryText}>{form.secondary}</Text>
                </TouchableOpacity>
              )}
            </View>
        </ScrollView>
      </LinearGradient>
    </FeedbackDialog>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.9)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  modal: {
    width: "100%",
    maxWidth: 390,
    maxHeight: "100%",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(0, 255, 179, 0.3)",
    overflow: "hidden",
  },
  gradient: { flexShrink: 1 },
  padding: { paddingHorizontal: 21, paddingTop: 28, paddingBottom: 20 },
  compact: { padding: 14 },
  smallIcon: { width: 56, height: 56 },
  nicknameCard: {
    backgroundColor: "#101B20",
    borderColor: "rgba(0,255,179,0.25)",
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
    gap: 7,
  },
  nicknameHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  nicknameIcon: {
    width: 30,
    height: 30,
    backgroundColor: "rgba(0,255,179,0.1)",
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    color: "#FFFFFF",
    fontSize: 16,
    minHeight: 46,
    paddingHorizontal: 12,
    backgroundColor: "#041113",
    borderWidth: 1,
    borderColor: "rgba(0,255,179,0.45)",
    borderRadius: 12,
  },
  notice: { color: "#C2D1CE", fontSize: 13, lineHeight: 17 },
  privacy: { color: "#00FFB3", fontWeight: "bold", fontSize: 13 },
  error: { color: "#FFB6BC", fontSize: 14 },
  secondary: { marginTop: 8, minHeight: 44, justifyContent: "center", width: "100%" },
  secondaryText: { color: "#FFFFFF", fontWeight: "bold", textAlign: "center", fontSize: 15 },
  closeButton: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  content: {
    alignItems: "center",
  },
  iconContainer: {
    width: 76,
    height: 76,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 16,
    textAlign: "center",
  },
  stepsContainer: {
    width: "100%",
    gap: 16,
    marginBottom: 20,
  },
  stepCard: {
    flexDirection: "row",
    padding: 16,
    backgroundColor: "rgba(26, 26, 26, 0.5)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(0, 255, 179, 0.2)",
    gap: 16,
  },
  stepIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 255, 179, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  stepText: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  stepDescription: {
    fontSize: 14,
    color: "#C5C5C5",
    lineHeight: 20,
  },
  resendText: {
    marginTop: 12,
    color: "#00FFB3",
    textDecorationLine: "underline",
  },
  resendDisabled: {
    opacity: 0.5,
  },
  resendMessage: {
    marginTop: 8,
    color: "#C5C5C5",
  },
  button: {
    width: "100%",
    borderRadius: 999,
    overflow: "hidden",
  },
  buttonGradient: {
    paddingVertical: 16,
    alignItems: "center",
  },
  buttonText: {
    textAlign: "center",
    fontSize: 16,
    fontWeight: "bold",
    color: "#000000",
  },
})
