namespace Ball.Application.Tests;

/// <summary>A clock that always shows the same moment.</summary>
internal sealed class FixedTime(DateTimeOffset now) : TimeProvider
{
    public override DateTimeOffset GetUtcNow() => now;
}
