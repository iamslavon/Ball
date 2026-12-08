using Ball.Api.Persistence;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Ball.Api.Tests;

/// <summary>Runs the real API against its own in-memory SQLite database.</summary>
public sealed class BallApiFactory : WebApplicationFactory<Program>
{
    private readonly string _connectionString = $"Data Source=file:ball-tests-{Guid.NewGuid():N}?mode=memory&cache=shared";
    private readonly SqliteConnection _keepAlive;

    public BallApiFactory()
    {
        // A shared in-memory database lives as long as at least one connection to it is open
        _keepAlive = new SqliteConnection(_connectionString);
        _keepAlive.Open();
    }

    protected override void ConfigureWebHost(Microsoft.AspNetCore.Hosting.IWebHostBuilder builder) =>
        builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(
            new Dictionary<string, string?> { ["ConnectionStrings:Ball"] = _connectionString }));

    public async Task SeedAsync(params Ball.Domain.Tracks.Track[] tracks)
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        db.Tracks.AddRange(tracks);
        await db.SaveChangesAsync();
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing) _keepAlive.Dispose();
    }
}
