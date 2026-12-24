---
updated: 2026-11-18
audience: customers
---
# Security handbook

This handbook explains how we protect the data in your account, and what you can do yourself. It is written for owners, but every member can read it.

## Where your data is stored

### Data centers
All customer data is stored in two data centers in the European Union, one in Frankfurt and one in Dublin. Both are operated by the same hosting partner. The second location receives a copy of every change within one minute. If the first location fails, we switch to the second one. A switch like this usually takes less than ten minutes, and during that time the application is read-only. You can see all changes again as soon as the switch is finished. We practice this switch twice a year, always on a Sunday morning, and we announce it one week before on our status page.

### Encryption
Data is encrypted while it travels and while it is stored. Connections use TLS 1.3. Older versions than TLS 1.2 are refused. Stored data uses AES with 256-bit keys. The keys are kept in a separate system, and they are replaced every 90 days. Our support team has no access to these keys.

### Backups
We create a backup every night at 2:00 Central European Time. Each backup is kept for 35 days and is then deleted automatically. Backups are encrypted with a different key than the live data. If you deleted something by mistake, an owner can ask us to restore a single project. We need the name of the project and the approximate time of the deletion. Restoring one project normally takes one working day. We can't restore single tasks or comments, only whole projects.

## Access to your account

### Passwords
A password needs at least 12 characters. We don't ask you to change it regularly, because people then choose weaker ones. Instead, we compare new passwords with a list of known leaked passwords and refuse them. After 8 wrong attempts, the sign-in is blocked for 15 minutes.

### Sessions
A session ends after 14 days, or after 24 hours without any activity on a shared computer. Every member can see their open sessions in Profile, then Security, and end each of them. When an owner removes a member, all sessions of that person end immediately.

### Access by our staff
Our support team can't open your projects by default. If you want help with a specific project, an owner can give access for 48 hours in Settings, then Data, then Support access. Every action of our staff during this time is written to your activity log. You can end the access earlier with one click.

## Activity log

The activity log shows who did what in your account. It contains sign-ins, changes of roles, exports, new API keys and deleted projects. It doesn't contain the text of your tasks. On the Team plan, entries are kept for 12 months. On the Starter plan, they are kept for 30 days. An owner can download the log as a CSV file.

## If something goes wrong

### Report a problem
If you think that somebody else has used your account, change your password first, and end all open sessions. Then write to our security team. The address is in Settings, then Data. For reports like this, we answer within 4 hours, also at night and on weekends. Please don't send passwords or recovery codes in your message. We never ask for them.

### How we inform you
If data of your account is affected by an incident, we inform every owner by email within 72 hours after we have confirmed it. The email explains what happened, which data is affected, and what you should do. A final report follows within 30 days.

## Deleting data

When you delete a project, it stays in the trash for 30 days. During this time, every editor can restore it. After that, it is removed from the live system, and it disappears from the last backup 35 days later. If you delete the complete account, an owner has to confirm it twice, and we send an email to all other owners.
