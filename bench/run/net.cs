using System.Net;
using System.Net.Sockets;

string? line;
while ((line = Console.ReadLine()) != null)
    Console.WriteLine(IPAddress.TryParse(line, out var a) && a.AddressFamily == AddressFamily.InterNetwork ? a.ToString() : "-");
