import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Μοντέλο δεδομένων (Παράρτημα Α, Π.2 της εργασίας).
 *
 * Το Convex δεν έχει «unique» περιορισμούς. Η μοναδικότητα (email, ζεύγος
 * χρηστών) ελέγχεται μέσα στα mutations με ευρετήριο (index)· επειδή κάθε
 * mutation τρέχει ως ένα ατομικό transaction, δύο ταυτόχρονες εγγραφές δεν
 * μπορούν να περάσουν και οι δύο τον έλεγχο.
 *
 * Κάθε έγγραφο παίρνει αυτόματα `_id` και `_creationTime`. Το `_creationTime`
 * είναι η ταξινόμηση «νεότερο πρώτο» των posts και των μηνυμάτων.
 */
export default defineSchema({
  // User: name, email, κωδικός (μόνο hash). Λογαριασμός Google: provider + providerSubject.
  users: defineTable({
    name: v.string(),
    email: v.string(), // πάντα πεζά (κανονικοποιημένο)
    passwordHash: v.optional(v.string()), // λείπει στους λογαριασμούς Google
    provider: v.optional(v.string()), // π.χ. "google"
    providerSubject: v.optional(v.string()), // το μόνιμο id του χρήστη στον πάροχο (sub)
    searchName: v.optional(v.string()), // το όνομα χωρίς κεφαλαία/τόνους, για την αναζήτηση χρηστών
  })
    .index("by_email", ["email"])
    .index("by_identity", ["provider", "providerSubject"])
    .searchIndex("search_name", { searchField: "searchName" }),

  // Category: name, branch. Κρατάμε μόνο τα φύλλα του δέντρου.
  // path = η διαδρομή του φύλλου, π.χ. "study/computing/programming".
  categories: defineTable({
    name: v.string(),
    branch: v.string(), // "hobby" | "study" | "team"
    path: v.string(),
  })
    .index("by_branch", ["branch"])
    .index("by_path", ["path"]),

  // Post: title (5–255), content (20–1000), user, category.
  posts: defineTable({
    title: v.string(),
    content: v.string(),
    userId: v.id("users"),
    categoryId: v.id("categories"),
    branch: v.string(), // αντίγραφο του category.branch, για γρήγορη ροή ανά ενότητα
    searchText: v.string(), // τίτλος + περιεχόμενο χωρίς κεφαλαία/τόνους, για αναζήτηση
  })
    .index("by_branch", ["branch"])
    .index("by_category", ["categoryId"])
    .index("by_user", ["userId"]),

  // Contact: user, contact, accepted. Μία εγγραφή ανά ζεύγος, προς όποια κατεύθυνση.
  contacts: defineTable({
    userId: v.id("users"), // αυτός που έστειλε το αίτημα
    contactId: v.id("users"), // αυτός που το παίρνει
    accepted: v.boolean(),
    pairKey: v.string(), // ίδιο για (α,β) και (β,α)
  })
    .index("by_pair", ["pairKey"])
    .index("by_requester", ["userId", "accepted"])
    .index("by_recipient", ["contactId", "accepted"]),

  // Private::Conversation: sender, recipient. Μοναδικό ζεύγος χρηστών.
  privateConversations: defineTable({
    senderId: v.id("users"),
    recipientId: v.id("users"),
    pairKey: v.string(),
    lastMessageTime: v.number(), // για ταξινόμηση στη λίστα συνομιλιών
  })
    .index("by_pair", ["pairKey"])
    .index("by_sender", ["senderId"])
    .index("by_recipient", ["recipientId"]),

  // Private::Message: κείμενο, user, conversation, seen.
  privateMessages: defineTable({
    text: v.string(),
    userId: v.id("users"),
    conversationId: v.id("privateConversations"),
    seen: v.boolean(), // false μέχρι να το ανοίξει ο παραλήπτης
  })
    .index("by_conversation", ["conversationId"])
    .index("by_conversation_seen", ["conversationId", "seen"]),

  // Group::Conversation: name. Τα μέλη είναι στον πίνακα groupMembers (πολλά-προς-πολλά).
  groupConversations: defineTable({
    name: v.string(),
    lastMessageTime: v.number(),
  }),

  groupMembers: defineTable({
    conversationId: v.id("groupConversations"),
    userId: v.id("users"),
  })
    .index("by_conversation", ["conversationId"])
    .index("by_user", ["userId"])
    .index("by_conversation_user", ["conversationId", "userId"]),

  // Group::Message: content, user, conversation, seen_by, added_new_users.
  groupMessages: defineTable({
    text: v.string(),
    userId: v.id("users"),
    conversationId: v.id("groupConversations"),
    seenBy: v.array(v.id("users")),
    addedUsers: v.array(v.id("users")), // μη κενό στα ενημερωτικά μηνύματα προσθήκης
  }).index("by_conversation", ["conversationId"]),

  // Notification: ένα γεγονός για έναν χρήστη (νέο μήνυμα, αίτημα επαφής, απάντηση).
  notifications: defineTable({
    userId: v.id("users"), // ο παραλήπτης
    kind: v.union(
      v.literal("message"),
      v.literal("contact_request"),
      v.literal("contact_accepted"),
      v.literal("contact_declined"),
    ),
    // Ό,τι χρειάζεται η οθόνη: π.χ. { fromId, fromName, conversationId, text }
    data: v.any(),
    seen: v.boolean(),
  }).index("by_user_seen", ["userId", "seen"]),
});
