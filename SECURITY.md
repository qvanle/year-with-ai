# Security

This skill reads private chat history, so a leak matters more than any other bug. For example: a message, a key, a name or a path that reaches a shared or published page, a RotexAI sign-in that is written down or shown, or a page that another website can read.

## How to report

Report it privately with GitHub: open the **Security** tab of this repository and press **Report a vulnerability**. Please do not open a public issue or pull request for it.

Say what you did, what appeared and where. Use invented data to show it. Never send your own chats, keys or files.

## A limit to know

While your report page runs, another program running as you on the same computer can read the private folder (`~/.year-with-ai/`) anyway, and it can ask the report program to publish, signed in as an account of its own. It is not given the sign-in link or the questions of a publishing you started, and the dialog names the account before anything is sent. It could still read the sign-in address from the list of running programs. A program that runs as you is not kept out: do not run programs you do not trust.

## What is covered

The newest version on the `main` branch.

## If you found your own key in a chat

Revoke that key at the service that gave it. The skill removes keys when it saves your history, but your AI tool's own files may still hold it.
