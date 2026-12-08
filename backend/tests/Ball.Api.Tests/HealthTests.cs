using System.Net;

namespace Ball.Api.Tests;

public class HealthTests
{
    [Fact]
    public async Task The_api_reports_healthy()
    {
        using var factory = new BallApiFactory();

        var response = await factory.CreateClient().GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
