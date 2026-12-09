ALTER TABLE Shop ADD COLUMN logo TEXT;
CREATE TABLE ModerationDecision (
 id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
 kind TEXT NOT NULL, subjectId TEXT NOT NULL, title TEXT NOT NULL,
 status TEXT NOT NULL, feedback TEXT, reviewerId TEXT NOT NULL,
 createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(reviewerId) REFERENCES User(id) ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX ModerationDecision_kind_subjectId_createdAt_idx ON ModerationDecision(kind,subjectId,createdAt);
