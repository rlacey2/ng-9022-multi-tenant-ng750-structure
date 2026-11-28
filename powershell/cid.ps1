[System.Net.ServicePointManager]::ServerCertificateValidationCallback = { $true }
[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12 -bor [System.Net.SecurityProtocolType]::Tls13




# Define the API endpoint URL (replace 'cId' with your actual company ID if needed)



$uri = "https://localhost:4444/public/bycompany/cId"

try {
    # Make the GET request to the API
    $response = Invoke-RestMethod -Uri $uri -Method Get -ErrorAction Stop

    # Output the returned content (formatted as JSON for clear readability)
    $response | ConvertTo-Json -Depth 10
}
catch {
    Write-Error "Failed to retrieve data from $uri. Error: $_"
}
