STOP. Read README and CONTRIBUTING. Diff-only.

Fix the /api/students/:studentId/progress endpoint with a minimal, compilable diff:

Requirements
- Keep LEFT JOIN but exclude rows with null subjects using isNotNull(frameworkLessons.subject).
- Add school-ownership check: student must belong to currentUser.schoolId.
- Order with asc(frameworkLessons.subject), asc(frameworkLessons.sequence).
- Import asc, isNotNull from drizzle-orm.
- Single try/catch. No duplicate catch. Return JSON once.
- No deploy instructions.

Unified diff:
--- a/server/routes.ts
+++ b/server/routes.ts
@@ -<import-block-start>,+<import-block-end> @@
- import { eq, and, or, isNull, isNotNull, sql, desc, ne, inArray } from "drizzle-orm";
+ import { eq, and, or, isNull, isNotNull, sql, desc, ne, inArray, asc } from "drizzle-orm";

@@ -11323,7 +11323,7 @@ app.get('/api/students/:studentId/progress', async (req, res) => {
   try {
     if (!currentUser) return res.status(401).json({ message: "Unauthorized" });
-    if (!currentUser.schoolId) return res.status(403).json({ message: "School access required" });
+    if (!currentUser.schoolId) return res.status(403).json({ message: "School access required" });

+    // Ensure the student belongs to this school
+    const student = await db.query.students.findFirst({
+      where: (t, { eq, and }) => and(eq(t.id, studentId), eq(t.schoolId, currentUser.schoolId)),
+    });
+    if (!student) return res.status(404).json({ message: "Student not found" });

     // Fetch progress with lesson details
     const progressEntries = await db.select({
       id: studentProgress.id,
@@
     })
       .from(studentProgress)
-      .leftJoin(frameworkLessons, eq(studentProgress.lessonId, frameworkLessons.id))
-      .where(eq(studentProgress.studentId, studentId))
-      .orderBy(frameworkLessons.subject, frameworkLessons.sequence);
+      .leftJoin(frameworkLessons, eq(studentProgress.lessonId, frameworkLessons.id))
+      .where(and(
+        eq(studentProgress.studentId, studentId),
+        isNotNull(frameworkLessons.subject)
+      ))
+      .orderBy(asc(frameworkLessons.subject), asc(frameworkLessons.sequence));

-    res.json(progressEntries);
+    return res.json(progressEntries);
   } catch (error) {
     console.error(error);
     return res.status(500).json({ message: "Internal server error" });
   }
 });
