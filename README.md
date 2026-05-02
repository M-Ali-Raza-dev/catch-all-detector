# catch-all-detector

Detect catch-all email domains via SMTP probe (sends RCPT TO with a random local-part and watches for 250 acceptance).

## Install

```bash
npm install
```

## Usage

```bash
node index.js input.csv output.csv [emailCol=email]
```

Requires outbound port 25. Many ISPs and cloud providers block outbound 25, in which case probes will time out. Per-domain results are cached. Adds a `catch_all` column.

## License

MIT