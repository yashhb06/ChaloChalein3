# Quick Reference - Itinerary Editing

## 🎯 Quick Actions

### Edit an Activity
1. Find the activity card
2. Click ✏️ (edit icon) in top-right
3. Modify fields in modal
4. Click "Save Changes"
✅ Auto-saved to version history

### Delete an Activity
1. Find the activity card
2. Click 🗑️ (delete icon) in top-right
3. Confirm deletion
✅ Auto-saved to version history

### Modify with AI
1. Click "Modify with AI" button (purple, robot icon)
2. Type your request (e.g., "Add more food to Day 3")
3. Click Send or press Enter
4. Wait for AI to process
✅ Changes applied and saved

### View Version History
1. Click "Version History" button
2. Browse all saved versions
3. Click "Load" on any version to restore it
✅ Instant restore

---

## 💬 AI Modification Examples

### Replace Activities
```
"Replace Day 2 afternoon activity with a museum visit"
"Change morning activity on Day 3 to a food tour"
```

### Add More
```
"Add more food experiences to Day 3"
"Include shopping activities in Day 5"
"Add cultural experiences throughout"
```

### Adjust Timing
```
"Make Day 1 more relaxing"
"Change all morning activities to start at 10 AM"
"Reduce activity duration for Day 4"
```

### Budget Changes
```
"Reduce the budget for Day 4"
"Make Day 2 more budget-friendly"
"Add premium experiences to Day 6"
```

### Theme Changes
```
"Make the itinerary more family-friendly"
"Focus more on adventure activities"
"Add romantic experiences for couples"
```

---

## 🔄 Version History

### Auto-Save Triggers
- 2 seconds after any change
- After editing an activity
- After deleting an activity
- After AI modification
- When itinerary is first generated

### Version Descriptions
- "Initial itinerary generated"
- "Edited activity: [Name]"
- "Deleted activity: [Name]"
- "AI Modification: [Request]"
- "Auto-save"

### Restore a Version
1. Open version history
2. Find the version you want
3. Click "Load"
4. Itinerary instantly restored

---

## 🎨 Button Guide

| Button | Icon | Color | Action |
|--------|------|-------|--------|
| Save Itinerary | - | Blue | Manual save to file |
| Modify with AI | 🤖 | Purple | Open AI chat |
| Version History | 📜 | Default | View all versions |
| Add Activity | ➕ | Default | Add new activity |
| Edit Activity | ✏️ | Default | Edit activity details |
| Delete Activity | 🗑️ | Red | Delete activity |

---

## ⚡ Keyboard Shortcuts

### In AI Chat Modal
- **Enter** - Send message
- **Shift + Enter** - New line
- **Esc** - Close modal

### In Edit Modal
- **Enter** - Submit form (when in input)
- **Esc** - Cancel and close

---

## 💡 Pro Tips

1. **Before major changes** - Check version history to see current state
2. **Use AI for bulk changes** - Faster than editing multiple activities
3. **Be specific with AI** - "Add 2 food activities to Day 3" vs "more food"
4. **Review AI changes** - Always check what AI modified
5. **Save important versions** - Before experimenting with changes
6. **Use edit for small tweaks** - Time, cost, description adjustments

---

## 🐛 Troubleshooting

### AI Not Working
- Check if backend is running (http://localhost:5000)
- Try rephrasing your request
- Use manual editing as fallback

### Version Not Loading
- Refresh the page
- Check browser console for errors
- Versions stored in localStorage (check browser storage)

### Changes Not Saving
- Wait 2 seconds for auto-save
- Check version history to confirm
- Manual save as backup

### Budget Not Updating
- Should update automatically after edits
- Refresh page if stuck
- Check activity costs are numbers

---

## 📱 Mobile Usage

All features work on mobile:
- Tap edit/delete icons on activity cards
- AI chat modal is full-screen
- Version history scrollable
- Edit form optimized for mobile

---

## 🎯 Common Workflows

### Quick Fix Workflow
```
1. Spot error in activity
2. Click edit icon
3. Fix the field
4. Save
✅ Done in 10 seconds
```

### Major Restructure Workflow
```
1. Click "Modify with AI"
2. Describe changes
3. Review AI modifications
4. If not perfect, edit manually
5. Or try AI again with clearer request
✅ Done in 1-2 minutes
```

### Undo Workflow
```
1. Made a mistake
2. Click "Version History"
3. Find version before mistake
4. Click "Load"
✅ Instant undo
```

---

## 📊 What Gets Saved

### In Version History:
- ✅ Complete itinerary structure
- ✅ All activities with details
- ✅ Budget information
- ✅ Day structure
- ✅ Timestamp of change
- ✅ Description of change

### Not Saved:
- ❌ Map state
- ❌ UI preferences
- ❌ Chat history (cleared on close)

---

## 🔒 Data Safety

- All changes create a version
- Last 20 versions kept
- Stored in browser localStorage
- Survives page refresh
- Can always undo via history

---

**Need more help? Check `ITINERARY_EDITING_FEATURES.md` for complete documentation!**
