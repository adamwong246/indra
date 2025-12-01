export const htmlContent = (scriptPath: string, cssPath: string, title: string) => {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <link rel="stylesheet" href="${cssPath}">
</head>
<body>
    <div id="root"></div>
    <script type="module">
        await import("${scriptPath}")
    </script>
</body>
</html>
`;
};
