import { Search, X } from "lucide-react-native"
import { useState, type ReactNode } from "react"
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native"
import { useUserDirectory } from "@radar/features/connection/use-user-directory"
import type { IUserProfilePreview } from "@radar/types"
import { userDirectoryCopy as labels } from "./user-directory-copy"

export function UserDirectory({ children, onSelect }: {
  children: ReactNode
  onSelect: (user: IUserProfilePreview) => void
}) {
  const [open, setOpen] = useState(false)
  const search = useUserDirectory(open)

  function toggle() {
    if (open) search.changeQuery("")
    setOpen(!open)
  }

  return (
    <>
      <View style={styles.toolbar}>
        {open && (
          <TextInput
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel={labels.open}
            placeholder={labels.placeholder}
            placeholderTextColor="#A0AAA9"
            value={search.query}
            onChangeText={search.changeQuery}
            style={styles.input}
          />
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={open ? labels.close : labels.open}
          accessibilityState={{ expanded: open }}
          onPress={toggle}
          style={styles.toggle}
        >
          {open ? <X size={19} color="#1DE3F2" /> : <Search size={19} color="#1DE3F2" />}
        </Pressable>
      </View>

      {open && search.searching ? (
        <View style={styles.results}>
          {search.users.map((user) => {
            const name = user.displayName?.trim() || user.username || labels.unnamed
            return (
              <Pressable key={user.userId} onPress={() => onSelect(user)} accessibilityRole="button" style={styles.row}>
                <View style={styles.avatar}>
                  {user.Profile?.photoUrl
                    ? <Image style={styles.image} source={{ uri: user.Profile.photoUrl }} />
                    : <Text style={styles.name}>{name[0]?.toUpperCase()}</Text>}
                </View>
                <View style={styles.identity}>
                  <Text style={styles.name} numberOfLines={1}>{name}</Text>
                  <Text style={styles.alias} numberOfLines={1}>@{user.username}</Text>
                </View>
              </Pressable>
            )
          })}
          {search.isLoading && <Text accessibilityLiveRegion="polite" style={styles.hint}>{labels.loading}</Text>}
          {!search.isLoading && !search.error && search.users.length === 0 && (
            <Text accessibilityLiveRegion="polite" style={styles.hint}>{labels.empty}</Text>
          )}
          {search.error && <Text accessibilityLiveRegion="polite" style={styles.hint}>{labels.error}</Text>}
          {(search.error || search.hasMore) && (
            <Pressable accessibilityRole="button" style={styles.more} onPress={search.error ? search.retry : search.loadMore}>
              <Text style={styles.alias}>{search.error ? labels.retry : labels.more}</Text>
            </Pressable>
          )}
        </View>
      ) : children}
    </>
  )
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8, marginBottom: 16 },
  input: { flex: 1, borderRadius: 24, backgroundColor: "#1A1A1A", borderColor: "#00FFB350", borderWidth: 1, paddingHorizontal: 16, minHeight: 44, color: "#FFF" },
  toggle: { width: 44, height: 44, borderWidth: 1, borderColor: "#00FFB366", borderRadius: 22, alignItems: "center", justifyContent: "center" },
  results: { gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#1A1A1A", padding: 12, borderRadius: 12, borderColor: "#00FFB328", borderWidth: 1 },
  avatar: { width: 40, height: 40, borderRadius: 20, overflow: "hidden", backgroundColor: "#197387", alignItems: "center", justifyContent: "center" },
  image: { width: 40, height: 40 },
  identity: { flex: 1 },
  name: { color: "#FFF", fontWeight: "600" },
  alias: { color: "#1DE3F2", fontSize: 13 },
  hint: { color: "#BCC7C7", fontSize: 13 },
  more: { alignSelf: "flex-start", padding: 10, minHeight: 44 },
})
